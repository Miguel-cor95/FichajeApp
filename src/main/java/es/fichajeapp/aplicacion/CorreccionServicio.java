package es.fichajeapp.aplicacion;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import es.fichajeapp.aplicacion.puertos.AvisoCorreccion;
import es.fichajeapp.aplicacion.puertos.CanalMensajeria;
import es.fichajeapp.dominio.correccion.HoraLocalAdmin;
import es.fichajeapp.dominio.correccion.TipoCorreccion;
import es.fichajeapp.dominio.correccion.ValidadorCorreccion;
import es.fichajeapp.dominio.fichaje.CalculadoraJornadas;
import es.fichajeapp.dominio.fichaje.FichajeVigente;
import es.fichajeapp.dominio.fichaje.OrigenFichaje;
import es.fichajeapp.dominio.fichaje.TipoFichaje;
import es.fichajeapp.dominio.fichaje.Tramo;
import es.fichajeapp.infraestructura.persistencia.AdministradorEntidad;
import es.fichajeapp.infraestructura.persistencia.AdministradorRepositorio;
import es.fichajeapp.infraestructura.persistencia.CorreccionEntidad;
import es.fichajeapp.infraestructura.persistencia.CorreccionRepositorio;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpleadoRepositorio;
import es.fichajeapp.infraestructura.persistencia.EmpresaRepositorio;
import es.fichajeapp.infraestructura.persistencia.FichajeEntidad;
import es.fichajeapp.infraestructura.persistencia.FichajeRepositorio;

/**
 * Correcciones del administrador (RF-16, RF-17, RF-18): añadir un fichaje omitido,
 * cambiar su hora o anularlo, siempre con motivo. El fichaje original nunca se toca: la
 * corrección se guarda aparte (RN-09, D-06). Antes de guardar se comprueba RN-10 sobre
 * cómo quedarían los fichajes del empleado, y después se le avisa por el bot.
 */
@Service
public class CorreccionServicio {

    private static final Logger log = LoggerFactory.getLogger(CorreccionServicio.class);
    static final int MOTIVO_MAX = 500;

    /** El aviso de la hora repetida de octubre, si lo hay (RN-06). */
    public record Resultado(long fichajeId, Optional<String> aviso) {
    }

    private final EmpleadoRepositorio empleados;
    private final EmpresaRepositorio empresas;
    private final FichajeRepositorio fichajes;
    private final CorreccionRepositorio correcciones;
    private final AdministradorRepositorio administradores;
    private final FichajesVigentes vigentes;
    private final List<CanalMensajeria> canales;
    private final Clock reloj;
    private final ValidadorCorreccion validador = new ValidadorCorreccion();
    private final CalculadoraJornadas calculadora = new CalculadoraJornadas();

    public CorreccionServicio(EmpleadoRepositorio empleados, EmpresaRepositorio empresas, FichajeRepositorio fichajes,
            CorreccionRepositorio correcciones, AdministradorRepositorio administradores, FichajesVigentes vigentes,
            List<CanalMensajeria> canales, Clock reloj) {
        this.empleados = empleados;
        this.empresas = empresas;
        this.fichajes = fichajes;
        this.correcciones = correcciones;
        this.administradores = administradores;
        this.vigentes = vigentes;
        this.canales = canales;
        this.reloj = reloj;
    }

    /** Historial del tramo al que pertenece un fichaje (RF-17). Vacío si no es de la empresa. */
    @Transactional(readOnly = true)
    public Optional<HistorialTramo> historial(long empresaId, long fichajeId) {
        Optional<FichajeEntidad> fichaje = fichajes.findById(fichajeId);
        Optional<EmpleadoEntidad> empleado = fichaje.flatMap(f -> empleados.findByIdAndEmpresaId(f.getEmpleadoId(), empresaId));
        if (empleado.isEmpty()) {
            return Optional.empty();
        }
        ZoneId zona = zonaDe(empleado.get());
        Tramo tramo = calculadora.calcular(vigentes.todos(empleado.get().getId()), zona, reloj.instant()).stream()
                .flatMap(j -> j.tramos().stream())
                .filter(t -> t.entrada().id() == fichajeId
                        || t.salida().map(s -> s.id() == fichajeId).orElse(false))
                .findFirst()
                .orElse(null);

        List<Long> ids = new ArrayList<>();
        if (tramo != null) {
            ids.add(tramo.entrada().id());
            tramo.salida().ifPresent(s -> ids.add(s.id()));
        } else {
            ids.add(fichajeId);
        }
        Map<Long, String> autores = administradores.findAllById(
                        correcciones.findByFichajeIdInOrderByRealizadaEnAscIdAsc(ids).stream()
                                .map(CorreccionEntidad::getAdministradorId).toList())
                .stream().collect(Collectors.toMap(AdministradorEntidad::getId, AdministradorEntidad::getNombre));
        List<HistorialTramo.Fichaje> lista = ids.stream()
                .map(id -> fichajes.findById(id).orElseThrow())
                .map(original -> new HistorialTramo.Fichaje(original, vigentes.vigente(original).orElse(null),
                        correcciones.findByFichajeIdInOrderByRealizadaEnAscIdAsc(List.of(original.getId())).stream()
                                .map(c -> new HistorialTramo.Linea(c, autores.getOrDefault(c.getAdministradorId(), "—")))
                                .toList()))
                .toList();
        return Optional.of(new HistorialTramo(empleado.get(), zona, tramo, lista));
    }

    /** Añade un fichaje omitido, por ejemplo la salida de un tramo pendiente (HU-07.1). */
    @Transactional
    public Optional<Resultado> anadir(long empresaId, long administradorId, long empleadoId, TipoFichaje tipo,
            LocalDate fecha, LocalTime hora, String motivo) {
        Optional<EmpleadoEntidad> empleado = bloquear(empresaId, empleadoId);
        if (empleado.isEmpty()) {
            return Optional.empty();
        }
        ZoneId zona = zonaDe(empleado.get());
        HoraConvertida nueva = convertir(fecha, hora, zona);
        List<FichajeVigente> antes = vigentes.todos(empleadoId);
        List<FichajeVigente> despues = new ArrayList<>(antes);
        despues.add(new FichajeVigente(Long.MAX_VALUE, tipo, nueva.instante(), OrigenFichaje.CORRECCION));
        comprobar(antes, despues, motivo);

        Instant ahora = reloj.instant();
        FichajeEntidad anadido = fichajes.save(new FichajeEntidad(empleadoId, tipo, nueva.instante(),
                OrigenFichaje.CORRECCION, ahora));
        correcciones.save(new CorreccionEntidad(anadido.getId(), TipoCorreccion.ANADIR, null, nueva.instante(),
                motivo.strip(), administradorId, ahora));
        avisarAlConfirmar(new AvisoCorreccion(empleadoId, tipo, TipoCorreccion.ANADIR, null, nueva.instante(),
                motivo.strip(), zona));
        return Optional.of(new Resultado(anadido.getId(), nueva.aviso()));
    }

    /** Cambia la hora de un fichaje (HU-07.2). */
    @Transactional
    public Optional<Resultado> cambiarHora(long empresaId, long administradorId, long fichajeId, LocalDate fecha,
            LocalTime hora, String motivo) {
        Optional<FichajeAEditar> objetivo = fichajeDeLaEmpresa(empresaId, fichajeId);
        if (objetivo.isEmpty()) {
            return Optional.empty();
        }
        FichajeAEditar f = objetivo.get();
        HoraConvertida nueva = convertir(fecha, hora, f.zona());
        List<FichajeVigente> antes = vigentes.todos(f.empleado().getId());
        List<FichajeVigente> despues = antes.stream()
                .map(v -> v.id() == fichajeId ? new FichajeVigente(v.id(), v.tipo(), nueva.instante(), v.origen()) : v)
                .toList();
        comprobar(antes, despues, motivo);

        correcciones.save(new CorreccionEntidad(fichajeId, TipoCorreccion.CAMBIAR_HORA, f.vigente().instante(),
                nueva.instante(), motivo.strip(), administradorId, reloj.instant()));
        avisarAlConfirmar(new AvisoCorreccion(f.empleado().getId(), f.vigente().tipo(), TipoCorreccion.CAMBIAR_HORA,
                f.vigente().instante(), nueva.instante(), motivo.strip(), f.zona()));
        return Optional.of(new Resultado(fichajeId, nueva.aviso()));
    }

    /** Anula un fichaje, por ejemplo una entrada pulsada por error (HU-07.3). */
    @Transactional
    public Optional<Resultado> anular(long empresaId, long administradorId, long fichajeId, String motivo) {
        Optional<FichajeAEditar> objetivo = fichajeDeLaEmpresa(empresaId, fichajeId);
        if (objetivo.isEmpty()) {
            return Optional.empty();
        }
        FichajeAEditar f = objetivo.get();
        List<FichajeVigente> antes = vigentes.todos(f.empleado().getId());
        List<FichajeVigente> despues = antes.stream().filter(v -> v.id() != fichajeId).toList();
        comprobar(antes, despues, motivo);

        correcciones.save(new CorreccionEntidad(fichajeId, TipoCorreccion.ANULAR, f.vigente().instante(), null,
                motivo.strip(), administradorId, reloj.instant()));
        avisarAlConfirmar(new AvisoCorreccion(f.empleado().getId(), f.vigente().tipo(), TipoCorreccion.ANULAR,
                f.vigente().instante(), null, motivo.strip(), f.zona()));
        return Optional.of(new Resultado(fichajeId, Optional.empty()));
    }

    private record FichajeAEditar(EmpleadoEntidad empleado, FichajeVigente vigente, ZoneId zona) {
    }

    private record HoraConvertida(Instant instante, Optional<String> aviso) {
    }

    private Optional<FichajeAEditar> fichajeDeLaEmpresa(long empresaId, long fichajeId) {
        Optional<FichajeEntidad> fichaje = fichajes.findById(fichajeId);
        if (fichaje.isEmpty()) {
            return Optional.empty();
        }
        Optional<EmpleadoEntidad> empleado = bloquear(empresaId, fichaje.get().getEmpleadoId());
        if (empleado.isEmpty()) {
            return Optional.empty();
        }
        FichajeVigente vigente = vigentes.vigente(fichaje.get())
                .orElseThrow(() -> new OperacionNoPermitida("Este fichaje ya está anulado."));
        return Optional.of(new FichajeAEditar(empleado.get(), vigente, zonaDe(empleado.get())));
    }

    /** Bloquea al empleado para que la corrección no se cruce con un fichaje del bot (plan 5). */
    private Optional<EmpleadoEntidad> bloquear(long empresaId, long empleadoId) {
        if (empleados.findByIdAndEmpresaId(empleadoId, empresaId).isEmpty()) {
            return Optional.empty();
        }
        return empleados.bloquear(empleadoId);
    }

    private void comprobar(List<FichajeVigente> antes, List<FichajeVigente> despues, String motivo) {
        if (motivo != null && motivo.strip().length() > MOTIVO_MAX) {
            throw new OperacionNoPermitida("El motivo puede tener como mucho " + MOTIVO_MAX + " caracteres.");
        }
        validador.validar(antes, despues, motivo, reloj.instant()).ifPresent(problema -> {
            throw new OperacionNoPermitida(problema);
        });
    }

    private static HoraConvertida convertir(LocalDate fecha, LocalTime hora, ZoneId zona) {
        return switch (HoraLocalAdmin.convertir(fecha, hora, zona)) {
            case HoraLocalAdmin.Valida v -> new HoraConvertida(v.instante(), Optional.empty());
            case HoraLocalAdmin.Repetida r -> new HoraConvertida(r.instante(), Optional.of(r.aviso()));
            case HoraLocalAdmin.Inexistente i -> throw new OperacionNoPermitida(i.motivo());
        };
    }

    private ZoneId zonaDe(EmpleadoEntidad empleado) {
        return empresas.findById(empleado.getEmpresaId()).orElseThrow().getZonaHoraria();
    }

    /** El aviso sale solo si la corrección se ha guardado, y un fallo al enviarlo no la deshace. */
    private void avisarAlConfirmar(AvisoCorreccion aviso) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                for (CanalMensajeria canal : canales) {
                    try {
                        canal.avisarCorreccion(aviso);
                    } catch (RuntimeException e) {
                        log.warn("No se ha podido avisar al empleado {} de una corrección: {}", aviso.empleadoId(),
                                e.getMessage());
                    }
                }
            }
        });
    }
}
