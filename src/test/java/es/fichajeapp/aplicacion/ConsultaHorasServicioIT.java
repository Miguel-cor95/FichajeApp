package es.fichajeapp.aplicacion;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import es.fichajeapp.dominio.fichaje.EstadoTramo;
import es.fichajeapp.dominio.fichaje.Jornada;
import es.fichajeapp.dominio.fichaje.OrigenFichaje;
import es.fichajeapp.dominio.fichaje.TipoFichaje;
import es.fichajeapp.dominio.fichaje.Tramo;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpleadoRepositorio;
import es.fichajeapp.infraestructura.persistencia.FichajeEntidad;
import es.fichajeapp.infraestructura.persistencia.FichajeRepositorio;
import es.fichajeapp.soporte.DatosPrueba;
import es.fichajeapp.soporte.RelojPrueba;

/**
 * T-13: consultas de hoy y de la semana (RF-07, RF-08, HU-03). El martes 24/11/2026 la
 * semana va del lunes 23 al domingo 29. Horas de los comentarios: Madrid (UTC+1).
 */
@SpringBootTest
@ActiveProfiles("test")
class ConsultaHorasServicioIT {

    private static final LocalDate LUNES = LocalDate.parse("2026-11-23");
    private static final LocalDate MARTES = LocalDate.parse("2026-11-24");

    @Autowired ConsultaHorasServicio servicio;
    @Autowired DatosPrueba datos;
    @Autowired RelojPrueba reloj;
    @Autowired EmpleadoRepositorio empleados;
    @Autowired FichajeRepositorio fichajes;

    long empresaId;
    long ana;

    @BeforeEach
    void preparar() {
        datos.limpiar();
        empresaId = datos.crearEmpresa("Talleres Norte");
        ana = empleados.save(new EmpleadoEntidad(empresaId, "Ana", "López", null, Instant.now())).getId();
    }

    @AfterEach
    void soltarReloj() {
        reloj.soltar();
    }

    @Test
    void hoyIncluyeElTramoEnCursoHastaAhoraYEsProvisional() { // HU-03.1
        guardar(ana, TipoFichaje.ENTRADA, "2026-11-24T07:02:00Z");   // 08:02
        guardar(ana, TipoFichaje.SALIDA, "2026-11-24T13:00:00Z");    // 14:00
        guardar(ana, TipoFichaje.ENTRADA, "2026-11-24T14:00:00Z");   // 15:00
        reloj.fijar(Instant.parse("2026-11-24T15:12:00Z"));          // 16:12

        ConsultaHorasServicio.Consulta hoy = servicio.hoy(ana);

        assertThat(hoy.jornadas()).singleElement().satisfies(jornada -> {
            assertThat(jornada.fecha()).isEqualTo(MARTES);
            assertThat(jornada.tramos()).extracting(Tramo::estado)
                    .containsExactly(EstadoTramo.CERRADO, EstadoTramo.EN_CURSO);
        });
        assertThat(hoy.total()).isEqualTo(Duration.ofMinutes(5 * 60 + 58 + 72));   // 7 h 10 min
        assertThat(hoy.totalProvisional()).isTrue();
        assertThat(hoy.referencia()).isEqualTo(Instant.parse("2026-11-24T15:12:00Z"));
    }

    @Test
    void hoySinFichajesDevuelveUnaJornadaVacia() {
        reloj.fijar(Instant.parse("2026-11-24T10:00:00Z"));

        ConsultaHorasServicio.Consulta hoy = servicio.hoy(ana);

        assertThat(hoy.jornadas()).singleElement().satisfies(jornada -> {
            assertThat(jornada.fecha()).isEqualTo(MARTES);
            assertThat(jornada.tramos()).isEmpty();
        });
        assertThat(hoy.total()).isEqualTo(Duration.ZERO);
        assertThat(hoy.totalProvisional()).isFalse();
    }

    @Test
    void unTramoPendienteDeSalidaApareceYNoSuma() { // HU-03.3, RN-04
        guardar(ana, TipoFichaje.ENTRADA, "2026-11-23T07:05:00Z");   // lun 08:05, sin salida
        reloj.fijar(Instant.parse("2026-11-24T10:00:00Z"));

        ConsultaHorasServicio.Consulta semana = servicio.semana(ana);

        Jornada lunes = semana.jornadas().getFirst();
        assertThat(lunes.tramos()).extracting(Tramo::estado).containsExactly(EstadoTramo.PENDIENTE_DE_SALIDA);
        assertThat(semana.total()).isEqualTo(Duration.ZERO);
        assertThat(semana.totalProvisional()).isFalse();
    }

    @Test
    void laSemanaVaDeLunesADomingoConLosDiasVacios() { // HU-03.2, RN-05
        // Turno de noche del domingo anterior: cuenta en esa semana, no en esta.
        guardar(ana, TipoFichaje.ENTRADA, "2026-11-22T21:00:00Z");   // dom 22/11 22:00
        guardar(ana, TipoFichaje.SALIDA, "2026-11-23T05:00:00Z");    // lun 06:00
        guardar(ana, TipoFichaje.ENTRADA, "2026-11-23T07:00:00Z");   // lun 08:00
        guardar(ana, TipoFichaje.SALIDA, "2026-11-23T15:05:00Z");    // lun 16:05
        guardar(ana, TipoFichaje.ENTRADA, "2026-11-24T21:00:00Z");   // mar 22:00
        guardar(ana, TipoFichaje.SALIDA, "2026-11-25T05:00:00Z");    // mié 06:00
        reloj.fijar(Instant.parse("2026-11-25T10:00:00Z"));

        ConsultaHorasServicio.Consulta semana = servicio.semana(ana);

        assertThat(semana.jornadas()).extracting(Jornada::fecha)
                .containsExactlyElementsOf(LUNES.datesUntil(LUNES.plusDays(7)).toList());
        assertThat(semana.jornadas()).extracting(Jornada::total).containsExactly(
                Duration.ofMinutes(8 * 60 + 5), Duration.ofHours(8), Duration.ZERO, Duration.ZERO,
                Duration.ZERO, Duration.ZERO, Duration.ZERO);
        assertThat(semana.total()).isEqualTo(Duration.ofMinutes(16 * 60 + 5));
        assertThat(semana.totalProvisional()).isFalse();
    }

    @Test
    void elDomingoPorLaNocheSigueSiendoLaMismaSemana() {
        reloj.fijar(Instant.parse("2026-11-29T22:30:00Z"));   // dom 29/11 23:30

        assertThat(servicio.semana(ana).jornadas().getFirst().fecha()).isEqualTo(LUNES);
    }

    @Test
    void hoyEsElDiaDeLaZonaDeLaEmpresa() { // P-05
        long canarias = datos.crearEmpresa("Panadería Atlántica", "Atlantic/Canary");
        long pedro = empleados.save(new EmpleadoEntidad(canarias, "Pedro", "Díaz", null, Instant.now())).getId();
        guardar(pedro, TipoFichaje.ENTRADA, "2026-11-23T23:10:00Z");   // 23:10 en Canarias, 00:10 en Madrid
        reloj.fijar(Instant.parse("2026-11-23T23:40:00Z"));

        ConsultaHorasServicio.Consulta hoy = servicio.hoy(pedro);

        assertThat(hoy.zonaEmpresa()).isEqualTo(ZoneId.of("Atlantic/Canary"));
        assertThat(hoy.jornadas()).singleElement().satisfies(jornada -> {
            assertThat(jornada.fecha()).isEqualTo(LUNES);
            assertThat(jornada.total()).isEqualTo(Duration.ofMinutes(30));
        });
    }

    @Test
    void soloCuentanLosFichajesDelEmpleado() {
        long luis = empleados.save(new EmpleadoEntidad(empresaId, "Luis", "Pérez", null, Instant.now())).getId();
        guardar(luis, TipoFichaje.ENTRADA, "2026-11-24T07:00:00Z");
        guardar(luis, TipoFichaje.SALIDA, "2026-11-24T15:00:00Z");
        reloj.fijar(Instant.parse("2026-11-24T16:00:00Z"));

        assertThat(servicio.hoy(ana).total()).isEqualTo(Duration.ZERO);
        assertThat(servicio.hoy(luis).total()).isEqualTo(Duration.ofHours(8));
    }

    private void guardar(long empleadoId, TipoFichaje tipo, String instante) {
        Instant hora = Instant.parse(instante);
        fichajes.save(new FichajeEntidad(empleadoId, tipo, hora, OrigenFichaje.BOT, hora));
    }
}
