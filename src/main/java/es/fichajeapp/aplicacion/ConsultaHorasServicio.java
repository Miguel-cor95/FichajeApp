package es.fichajeapp.aplicacion;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import es.fichajeapp.dominio.fichaje.CalculadoraJornadas;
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
        return new Consulta(jornadas(empleadoId, hoy, hoy, zona, ahora), ahora, zona);
    }

    /** Las siete jornadas de la semana actual, de lunes a domingo. */
    @Transactional(readOnly = true)
    public Consulta semana(long empleadoId) {
        Instant ahora = reloj.instant();
        ZoneId zona = zonaDe(empleadoId);
        LocalDate lunes = ahora.atZone(zona).toLocalDate().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        return new Consulta(jornadas(empleadoId, lunes, lunes.plusDays(6), zona, ahora), ahora, zona);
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
     */
    public record Consulta(List<Jornada> jornadas, Instant referencia, ZoneId zonaEmpresa) {

        public Duration total() {
            return jornadas.stream().map(Jornada::total).reduce(Duration.ZERO, Duration::plus);
        }

        public boolean totalProvisional() {
            return jornadas.stream().anyMatch(Jornada::totalProvisional);
        }
    }
}
