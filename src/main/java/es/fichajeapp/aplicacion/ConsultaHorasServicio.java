package es.fichajeapp.aplicacion;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import es.fichajeapp.dominio.fichaje.CalculadoraJornadas;
import es.fichajeapp.dominio.fichaje.FichajeVigente;
import es.fichajeapp.dominio.fichaje.Jornada;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpleadoRepositorio;
import es.fichajeapp.infraestructura.persistencia.EmpresaRepositorio;

/**
 * Horas de un empleado hoy y en la semana actual (RF-07, RF-08, HU-03). Las fechas son
 * las de la zona horaria de su empresa, y un tramo en curso suma hasta ahora.
 */
@Service
public class ConsultaHorasServicio {

    private final EmpleadoRepositorio empleados;
    private final EmpresaRepositorio empresas;
    private final FichajesVigentes vigentes;
    private final Clock reloj;
    private final CalculadoraJornadas calculadora = new CalculadoraJornadas();

    /** Lo que alcanza /historial (P-09). */
    static final int DIAS_HISTORIAL = 30;

    public ConsultaHorasServicio(EmpleadoRepositorio empleados, EmpresaRepositorio empresas,
            FichajesVigentes vigentes, Clock reloj) {
        this.empleados = empleados;
        this.empresas = empresas;
        this.vigentes = vigentes;
        this.reloj = reloj;
    }

    /** Jornada de hoy. Si no hay fichajes, una jornada sin tramos. */
    @Transactional(readOnly = true)
    public Consulta hoy(long empleadoId) {
        Instant ahora = reloj.instant();
        ZoneId zona = zonaDe(empleadoId);
        LocalDate hoy = ahora.atZone(zona).toLocalDate();
        return new Consulta(jornadas(empleadoId, hoy, hoy, zona, ahora), ahora, zona, Set.of());
    }

    /** Las siete jornadas de la semana actual, de lunes a domingo. */
    @Transactional(readOnly = true)
    public Consulta semana(long empleadoId) {
        Instant ahora = reloj.instant();
        ZoneId zona = zonaDe(empleadoId);
        LocalDate lunes = ahora.atZone(zona).toLocalDate().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        return new Consulta(jornadas(empleadoId, lunes, lunes.plusDays(6), zona, ahora), ahora, zona, Set.of());
    }

    /**
     * Las jornadas de los últimos 30 días, hoy incluido (RF-19, P-09), con los fichajes
     * corregidos para marcarlas (HU-08.2).
     */
    @Transactional(readOnly = true)
    public Consulta historial(long empleadoId) {
        Instant ahora = reloj.instant();
        ZoneId zona = zonaDe(empleadoId);
        LocalDate hoy = ahora.atZone(zona).toLocalDate();
        List<Jornada> dias = jornadas(empleadoId, hoy.minusDays(DIAS_HISTORIAL - 1), hoy, zona, ahora);
        List<Long> ids = dias.stream().flatMap(j -> j.tramos().stream())
                .flatMap(t -> Stream.concat(Stream.of(t.entrada().id()), t.salida().map(s -> s.id()).stream()))
                .toList();
        return new Consulta(dias, ahora, zona, vigentes.corregidos(ids));
    }

    /** Lunes de la semana actual en la zona de la empresa: el listado abre en esa semana (HU-05.1). */
    public LocalDate lunesDeEstaSemana(ZoneId zona) {
        return reloj.instant().atZone(zona).toLocalDate().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    /**
     * Listado del panel (RF-12, RF-13, HU-05). Se cargan todos los fichajes de la empresa
     * para encontrar también los tramos pendientes que no salen en pantalla (D-24, HU-05.4).
     *
     * @param empleadoId vacío para todos; si no es de la empresa, el resultado está vacío (RN-11)
     */
    @Transactional(readOnly = true)
    public Optional<ListadoFichajes> listado(long empresaId, Optional<Long> empleadoId, LocalDate desde,
            LocalDate hasta) {
        List<EmpleadoEntidad> plantilla = empleados.findByEmpresaIdOrderByApellidosAscNombreAsc(empresaId);
        if (empleadoId.isPresent() && plantilla.stream().noneMatch(e -> e.getId().equals(empleadoId.get()))) {
            return Optional.empty();
        }
        ZoneId zona = empresas.findById(empresaId).orElseThrow().getZonaHoraria();
        Instant ahora = reloj.instant();
        Map<Long, List<FichajeVigente>> porEmpleado =
                vigentes.deEmpleados(plantilla.stream().map(EmpleadoEntidad::getId).toList());

        List<ListadoFichajes.Bloque> bloques = new ArrayList<>();
        List<ListadoFichajes.Pendiente> pendientesFuera = new ArrayList<>();
        for (EmpleadoEntidad empleado : plantilla) {
            boolean visible = empleadoId.map(id -> id.equals(empleado.getId())).orElse(true);
            List<Jornada> todas = calculadora.calcular(porEmpleado.getOrDefault(empleado.getId(), List.of()), zona, ahora);
            List<Jornada> enFechas = todas.stream()
                    .filter(j -> !j.fecha().isBefore(desde) && !j.fecha().isAfter(hasta))
                    .toList();
            if (visible && (empleado.isActivo() || !enFechas.isEmpty())) {
                bloques.add(new ListadoFichajes.Bloque(empleado, enFechas));
            }
            for (Jornada jornada : todas) {
                boolean enPantalla = visible && enFechas.contains(jornada);
                jornada.tramos().stream()
                        .filter(ListadoFichajes::pendiente)
                        .filter(tramo -> !enPantalla)
                        .forEach(tramo -> pendientesFuera.add(
                                new ListadoFichajes.Pendiente(empleado, jornada.fecha(), tramo)));
            }
        }
        pendientesFuera.sort(Comparator.comparing(p -> p.tramo().entrada().instante()));
        List<Long> enPantalla = bloques.stream()
                .flatMap(b -> b.jornadas().stream())
                .flatMap(j -> j.tramos().stream())
                .flatMap(t -> Stream.concat(Stream.of(t.entrada().id()),
                        t.salida().map(s -> s.id()).stream()))
                .toList();
        return Optional.of(new ListadoFichajes(desde, hasta, zona, bloques, pendientesFuera,
                vigentes.corregidos(enPantalla)));
    }

    private List<Jornada> jornadas(long empleadoId, LocalDate primero, LocalDate ultimo, ZoneId zona,
            Instant ahora) {
        Instant desde = primero.atStartOfDay(zona).toInstant();
        Instant hasta = ultimo.plusDays(1).atStartOfDay(zona).toInstant();
        Map<LocalDate, Jornada> porFecha = calculadora
                .calcular(vigentes.entre(empleadoId, desde, hasta), zona, ahora).stream()
                .collect(Collectors.toMap(Jornada::fecha, Function.identity()));
        return primero.datesUntil(ultimo.plusDays(1))
                .map(fecha -> porFecha.getOrDefault(fecha, new Jornada(fecha, List.of())))
                .toList();
    }

    private ZoneId zonaDe(long empleadoId) {
        EmpleadoEntidad empleado = empleados.findById(empleadoId).orElseThrow();
        return empresas.findById(empleado.getEmpresaId()).orElseThrow().getZonaHoraria();
    }

    /**
     * Resultado de una consulta: una jornada por día, aunque esté vacía.
     *
     * @param referencia hasta dónde suma un tramo en curso («provisional, hasta las 16:12»)
     * @param corregidos fichajes con alguna corrección (solo en /historial)
     */
    public record Consulta(List<Jornada> jornadas, Instant referencia, ZoneId zonaEmpresa, Set<Long> corregidos) {

        /** Si algún fichaje de la jornada se ha corregido (HU-08.2). */
        public boolean corregida(Jornada jornada) {
            return jornada.tramos().stream().anyMatch(t -> corregidos.contains(t.entrada().id())
                    || t.salida().map(s -> corregidos.contains(s.id())).orElse(false));
        }

        public Duration total() {
            return jornadas.stream().map(Jornada::total).reduce(Duration.ZERO, Duration::plus);
        }

        public boolean totalProvisional() {
            return jornadas.stream().anyMatch(Jornada::totalProvisional);
        }
    }
}
