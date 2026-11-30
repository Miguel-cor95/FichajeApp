package es.fichajeapp.aplicacion;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import es.fichajeapp.dominio.fichaje.CalculadoraJornadas;
import es.fichajeapp.dominio.fichaje.FichajeVigente;
import es.fichajeapp.dominio.fichaje.Jornada;
import es.fichajeapp.dominio.fichaje.OrigenFichaje;
import es.fichajeapp.dominio.fichaje.ReglasFichaje;
import es.fichajeapp.dominio.fichaje.ResultadoFichaje;
import es.fichajeapp.dominio.fichaje.TipoFichaje;
import es.fichajeapp.dominio.fichaje.Tramo;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpleadoRepositorio;
import es.fichajeapp.infraestructura.persistencia.EmpresaRepositorio;
import es.fichajeapp.infraestructura.persistencia.FichajeEntidad;
import es.fichajeapp.infraestructura.persistencia.FichajeRepositorio;
import es.fichajeapp.infraestructura.persistencia.VinculacionEntidad;
import es.fichajeapp.infraestructura.persistencia.VinculacionRepositorio;

/**
 * Fichar la entrada o la salida (RF-04, RF-05, RF-06) siguiendo el recorrido del plan 2.4.
 * Todo va en una transacción: o se guardan el fichaje y el mensaje, o nada.
 */
@Service
public class FicharServicio {

    /**
     * Fichajes anteriores que se tienen en cuenta al aplicar las reglas: medio año (D-23).
     * Un tramo pendiente de salida más antiguo ya no se recuerda al fichar, pero sigue
     * guardado y el administrador lo ve en el panel.
     */
    static final Duration VENTANA_REGLAS = Duration.ofDays(183);

    private final MensajesDuplicados mensajes;
    private final VinculacionRepositorio vinculaciones;
    private final EmpleadoRepositorio empleados;
    private final EmpresaRepositorio empresas;
    private final FichajeRepositorio fichajes;
    private final FichajesVigentes vigentes;
    private final Clock reloj;
    private final ReglasFichaje reglas = new ReglasFichaje();
    private final CalculadoraJornadas calculadora = new CalculadoraJornadas();

    public FicharServicio(MensajesDuplicados mensajes, VinculacionRepositorio vinculaciones,
            EmpleadoRepositorio empleados, EmpresaRepositorio empresas, FichajeRepositorio fichajes,
            FichajesVigentes vigentes, Clock reloj) {
        this.mensajes = mensajes;
        this.vinculaciones = vinculaciones;
        this.empleados = empleados;
        this.empresas = empresas;
        this.fichajes = fichajes;
        this.vigentes = vigentes;
        this.reloj = reloj;
    }

    /**
     * @param instante  hora en que el canal recibió el mensaje, no la de proceso (RN-07)
     * @param idMensaje identificador del mensaje en el canal (en Telegram, el update_id)
     */
    @Transactional
    public ResultadoFichar fichar(String canal, String idExterno, TipoFichaje tipo, Instant instante,
            String idMensaje) {
        if (mensajes.yaProcesado(canal, idMensaje)) {
            return new ResultadoFichar.Duplicado();
        }
        ResultadoFichar resultado = atender(canal, idExterno, tipo, instante);
        mensajes.anotar(canal, idMensaje);
        return resultado;
    }

    private ResultadoFichar atender(String canal, String idExterno, TipoFichaje tipo, Instant instante) {
        Optional<VinculacionEntidad> vinculacion =
                vinculaciones.findByCanalAndIdExternoAndDesvinculadaEnIsNull(canal, idExterno);
        if (vinculacion.isEmpty()) {
            return new ResultadoFichar.SinVinculacion();
        }
        // Bloquea al empleado para que un fichaje y una corrección no se crucen (plan 5).
        EmpleadoEntidad empleado = empleados.bloquear(vinculacion.get().getEmpleadoId()).orElseThrow();
        if (!empleado.isActivo()) {
            return new ResultadoFichar.DeBaja();
        }
        ZoneId zona = empresas.findById(empleado.getEmpresaId()).orElseThrow().getZonaHoraria();

        List<FichajeVigente> anteriores =
                vigentes.entre(empleado.getId(), instante.minus(VENTANA_REGLAS), instante);
        ResultadoFichaje decision = reglas.decidir(tipo, instante, anteriores);
        if (!decision.aceptado()) {
            return new ResultadoFichar.Decidido(decision, instante, zona, Optional.empty(), Optional.empty());
        }

        FichajeEntidad guardado = fichajes.save(
                new FichajeEntidad(empleado.getId(), tipo, instante, OrigenFichaje.BOT, reloj.instant()));
        if (tipo == TipoFichaje.ENTRADA) {
            return new ResultadoFichar.Decidido(decision, instante, zona, Optional.empty(), Optional.empty());
        }

        // Salida: tramo que cierra y total de la jornada de su entrada (RN-05, plan 7.5).
        List<FichajeVigente> conLaSalida = new ArrayList<>(anteriores);
        conLaSalida.add(FichajesVigentes.original(guardado));
        Optional<Jornada> jornada = calculadora.calcular(conLaSalida, zona, instante).stream()
                .filter(dia -> dia.tramos().stream().anyMatch(tramo -> cierraCon(tramo, guardado)))
                .findFirst();
        Optional<Tramo> tramo = jornada.flatMap(dia -> dia.tramos().stream()
                .filter(t -> cierraCon(t, guardado))
                .findFirst());
        return new ResultadoFichar.Decidido(decision, instante, zona, tramo, jornada);
    }

    private static boolean cierraCon(Tramo tramo, FichajeEntidad salida) {
        return tramo.salida().map(s -> s.id() == salida.getId()).orElse(false);
    }
}
