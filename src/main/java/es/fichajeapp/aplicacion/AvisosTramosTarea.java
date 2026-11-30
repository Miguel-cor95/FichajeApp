package es.fichajeapp.aplicacion;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import es.fichajeapp.aplicacion.puertos.AvisoTramoPendiente;
import es.fichajeapp.aplicacion.puertos.CanalMensajeria;
import es.fichajeapp.dominio.fichaje.CalculadoraJornadas;
import es.fichajeapp.dominio.fichaje.EstadoTramo;
import es.fichajeapp.dominio.fichaje.Tramo;
import es.fichajeapp.infraestructura.persistencia.AvisoTramoEntidad;
import es.fichajeapp.infraestructura.persistencia.AvisoTramoRepositorio;
import es.fichajeapp.infraestructura.persistencia.EmpleadoRepositorio;
import es.fichajeapp.infraestructura.persistencia.EmpresaRepositorio;
import es.fichajeapp.infraestructura.persistencia.VinculacionEntidad;
import es.fichajeapp.infraestructura.persistencia.VinculacionRepositorio;

/**
 * Avisa al empleado cuando uno de sus tramos pasa a pendiente de salida (RF-20, HU-09.3),
 * una sola vez por tramo: el aviso enviado se anota en {@code aviso_tramo}. Se ejecuta cada
 * cinco minutos, solo con el bot encendido.
 */
@Component
public class AvisosTramosTarea {

    private static final Logger log = LoggerFactory.getLogger(AvisosTramosTarea.class);

    /**
     * Solo se avisa de los tramos con la entrada en las últimas 48 horas (D-26). Así, al
     * poner en marcha el aviso no llegan de golpe los de tramos olvidados hace meses.
     */
    static final Duration VENTANA = Duration.ofHours(48);

    private final VinculacionRepositorio vinculaciones;
    private final EmpleadoRepositorio empleados;
    private final EmpresaRepositorio empresas;
    private final AvisoTramoRepositorio avisos;
    private final FichajesVigentes vigentes;
    private final List<CanalMensajeria> canales;
    private final Clock reloj;
    private final CalculadoraJornadas calculadora = new CalculadoraJornadas();

    public AvisosTramosTarea(VinculacionRepositorio vinculaciones, EmpleadoRepositorio empleados,
            EmpresaRepositorio empresas, AvisoTramoRepositorio avisos, FichajesVigentes vigentes,
            List<CanalMensajeria> canales, Clock reloj) {
        this.vinculaciones = vinculaciones;
        this.empleados = empleados;
        this.empresas = empresas;
        this.avisos = avisos;
        this.vigentes = vigentes;
        this.canales = canales;
        this.reloj = reloj;
    }

    /** @return cuántos avisos se han anotado para enviar */
    @Scheduled(fixedDelayString = "PT5M", initialDelayString = "PT1M")
    @Transactional
    public int avisar() {
        if (canales.isEmpty()) {
            return 0;   // sin canal no se anota nada: se avisará cuando lo haya
        }
        Instant ahora = reloj.instant();
        List<AvisoTramoPendiente> pendientes = new ArrayList<>();
        for (VinculacionEntidad vinculacion : vinculaciones.findByDesvinculadaEnIsNull()) {
            long empleadoId = vinculacion.getEmpleadoId();
            ZoneId zona = empresas.findById(empleados.findById(empleadoId).orElseThrow().getEmpresaId())
                    .orElseThrow().getZonaHoraria();
            List<Tramo> tramos = calculadora.calcular(vigentes.entre(empleadoId, ahora.minus(VENTANA), ahora), zona, ahora)
                    .stream().flatMap(j -> j.tramos().stream()).toList();
            for (Tramo tramo : tramos) {
                Instant entrada = tramo.entrada().instante();
                if (tramo.estado() == EstadoTramo.PENDIENTE_DE_SALIDA && !entrada.isBefore(ahora.minus(VENTANA))
                        && !avisos.existsById(tramo.entrada().id())) {
                    avisos.save(new AvisoTramoEntidad(tramo.entrada().id(), ahora));
                    pendientes.add(new AvisoTramoPendiente(empleadoId, entrada, zona));
                }
            }
        }
        enviarAlConfirmar(pendientes);
        return pendientes.size();
    }

    /** Se envía tras guardar: si el envío falla, no se repite (se anota en el log). */
    private void enviarAlConfirmar(List<AvisoTramoPendiente> pendientes) {
        if (pendientes.isEmpty()) {
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                for (AvisoTramoPendiente aviso : pendientes) {
                    for (CanalMensajeria canal : canales) {
                        try {
                            canal.avisarTramoPendiente(aviso);
                        } catch (RuntimeException e) {
                            log.warn("No se ha podido avisar al empleado {} de su tramo pendiente: {}",
                                    aviso.empleadoId(), e.getMessage());
                        }
                    }
                }
            }
        });
    }
}
