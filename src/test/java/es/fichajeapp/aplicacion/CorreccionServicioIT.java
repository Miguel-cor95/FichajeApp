package es.fichajeapp.aplicacion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

import es.fichajeapp.aplicacion.puertos.AvisoCorreccion;
import es.fichajeapp.aplicacion.puertos.AvisoTramoPendiente;
import es.fichajeapp.aplicacion.puertos.CanalMensajeria;
import es.fichajeapp.dominio.correccion.TipoCorreccion;
import es.fichajeapp.dominio.fichaje.EstadoTramo;
import es.fichajeapp.dominio.fichaje.Jornada;
import es.fichajeapp.dominio.fichaje.OrigenFichaje;
import es.fichajeapp.dominio.fichaje.ResultadoFichaje.Motivo;
import es.fichajeapp.dominio.fichaje.TipoFichaje;
import es.fichajeapp.dominio.fichaje.Tramo;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpleadoRepositorio;
import es.fichajeapp.infraestructura.persistencia.FichajeEntidad;
import es.fichajeapp.infraestructura.persistencia.FichajeRepositorio;
import es.fichajeapp.infraestructura.persistencia.VinculacionEntidad;
import es.fichajeapp.infraestructura.persistencia.VinculacionRepositorio;
import es.fichajeapp.soporte.DatosPrueba;
import es.fichajeapp.soporte.RelojPrueba;

/**
 * T-32 y T-33: correcciones con motivo e historial, sin tocar el fichaje original (RN-09),
 * coherentes (RN-10) y avisando al empleado (RF-18) con un canal simulado. Hoy es el
 * martes 24/11/2026 a las 20:00 de Madrid.
 */
@SpringBootTest
@ActiveProfiles("test")
@Import(CorreccionServicioIT.CanalSimulado.class)
class CorreccionServicioIT {

    private static final Instant AHORA = Instant.parse("2026-11-24T19:00:00Z");
    private static final LocalDate LUNES = LocalDate.parse("2026-11-23");

    @TestConfiguration
    static class CanalSimulado {
        static final List<AvisoCorreccion> AVISOS = new CopyOnWriteArrayList<>();

        @Bean
        CanalMensajeria canalSimulado() {
            return new CanalMensajeria() {
                @Override
                public void avisarCorreccion(AvisoCorreccion aviso) {
                    AVISOS.add(aviso);
                }

                @Override
                public void avisarTramoPendiente(AvisoTramoPendiente aviso) {
                }
            };
        }
    }

    @Autowired CorreccionServicio servicio;
    @Autowired ConsultaHorasServicio consultas;
    @Autowired FicharServicio fichar;
    @Autowired DatosPrueba datos;
    @Autowired RelojPrueba reloj;
    @Autowired EmpleadoRepositorio empleados;
    @Autowired FichajeRepositorio fichajes;
    @Autowired VinculacionRepositorio vinculaciones;

    long empresaId;
    long adminId;
    EmpleadoEntidad luis;

    @BeforeEach
    void preparar() {
        datos.limpiar();
        empresaId = datos.crearEmpresa("Talleres Norte");
        adminId = datos.crearAdministrador(empresaId, "marta");
        luis = empleados.save(new EmpleadoEntidad(empresaId, "Luis", "Pérez", null, AHORA));
        reloj.fijar(AHORA);
        CanalSimulado.AVISOS.clear();
    }

    @AfterEach
    void soltarReloj() {
        reloj.soltar();
    }

    @Test
    void anadirLaSalidaCierraElTramoPendienteYElOriginalNoCambia() { // HU-07.1, RN-09
        FichajeEntidad entrada = guardar(TipoFichaje.ENTRADA, "2026-11-23T07:05:00Z");   // lun 08:05

        CorreccionServicio.Resultado hecho = servicio.anadir(empresaId, adminId, luis.getId(), TipoFichaje.SALIDA,
                LUNES, LocalTime.parse("17:30"), "Olvidó fichar la salida").orElseThrow();

        Tramo tramo = tramoDelLunes();
        assertThat(tramo.estado()).isEqualTo(EstadoTramo.CERRADO);
        assertThat(tramo.duracion()).isEqualTo(Duration.ofMinutes(9 * 60 + 25));
        assertThat(fichajes.findById(hecho.fichajeId())).get()
                .extracting(FichajeEntidad::getOrigen).isEqualTo(OrigenFichaje.CORRECCION);
        assertThat(fichajes.findById(entrada.getId())).get()
                .extracting(FichajeEntidad::getInstante).isEqualTo(entrada.getInstante());

        HistorialTramo historial = servicio.historial(empresaId, entrada.getId()).orElseThrow();
        assertThat(historial.fichajes()).hasSize(2);
        HistorialTramo.Linea linea = historial.fichajes().get(1).correcciones().getFirst();
        assertThat(linea.autor()).isEqualTo("marta");
        assertThat(linea.correccion().getTipo()).isEqualTo(TipoCorreccion.ANADIR);
        assertThat(linea.correccion().getInstanteAnterior()).isNull();
        assertThat(linea.correccion().getMotivo()).isEqualTo("Olvidó fichar la salida");
    }

    @Test
    void cambiarLaHoraDejaElAnteriorYElNuevoEnElHistorial() { // HU-07.2
        FichajeEntidad entrada = guardar(TipoFichaje.ENTRADA, "2026-11-23T07:05:00Z");
        guardar(TipoFichaje.SALIDA, "2026-11-23T15:00:00Z");

        servicio.cambiarHora(empresaId, adminId, entrada.getId(), LUNES, LocalTime.parse("08:00"),
                "Llegó a las 8 y fichó tarde").orElseThrow();

        assertThat(tramoDelLunes().duracion()).isEqualTo(Duration.ofHours(8));
        var linea = servicio.historial(empresaId, entrada.getId()).orElseThrow().fichajes().getFirst()
                .correcciones().getFirst();
        assertThat(linea.correccion().getInstanteAnterior()).isEqualTo(Instant.parse("2026-11-23T07:05:00Z"));
        assertThat(linea.correccion().getInstanteNuevo()).isEqualTo(Instant.parse("2026-11-23T07:00:00Z"));
        assertThat(fichajes.findById(entrada.getId())).get()
                .extracting(FichajeEntidad::getInstante).isEqualTo(Instant.parse("2026-11-23T07:05:00Z"));
    }

    @Test
    void anularUnaEntradaPulsadaPorErrorHaceQueDejeDeContar() { // HU-07.3
        guardar(TipoFichaje.ENTRADA, "2026-11-23T07:00:00Z");
        FichajeEntidad error = guardar(TipoFichaje.ENTRADA, "2026-11-23T07:01:00Z");
        guardar(TipoFichaje.SALIDA, "2026-11-23T15:00:00Z");

        servicio.anular(empresaId, adminId, error.getId(), "Pulsó dos veces").orElseThrow();

        Jornada lunes = consultas.semana(luis.getId()).jornadas().getFirst();
        assertThat(lunes.tramos()).singleElement().extracting(Tramo::duracion).isEqualTo(Duration.ofHours(8));
        HistorialTramo anulado = servicio.historial(empresaId, error.getId()).orElseThrow();
        assertThat(anulado.tramo()).isNull();
        assertThat(anulado.fichajes()).singleElement().satisfies(f -> assertThat(f.anulado()).isTrue());
        assertThatThrownBy(() -> servicio.anular(empresaId, adminId, error.getId(), "otra vez"))
                .isInstanceOf(OperacionNoPermitida.class).hasMessageContaining("ya está anulado");
    }

    @Test
    void sinMotivoNoSeGuarda() { // HU-07.4
        FichajeEntidad entrada = guardar(TipoFichaje.ENTRADA, "2026-11-23T07:05:00Z");

        assertThatThrownBy(() -> servicio.cambiarHora(empresaId, adminId, entrada.getId(), LUNES,
                LocalTime.parse("08:00"), " ")).isInstanceOf(OperacionNoPermitida.class)
                .hasMessage("Escribe el motivo de la corrección.");
        assertThat(datos.jdbc().queryForObject("SELECT COUNT(*) FROM correccion", Long.class)).isZero();
        assertThat(CanalSimulado.AVISOS).isEmpty();
    }

    @Test
    void unaCorreccionIncoherenteSeRechazaExplicandoPorQue() { // HU-07.5, RN-10
        guardar(TipoFichaje.ENTRADA, "2026-11-23T07:05:00Z");

        assertThatThrownBy(() -> servicio.anadir(empresaId, adminId, luis.getId(), TipoFichaje.SALIDA, LUNES,
                LocalTime.parse("07:00"), "salida")).hasMessage("Quedaría una salida sin su entrada.");
        assertThatThrownBy(() -> servicio.anadir(empresaId, adminId, luis.getId(), TipoFichaje.SALIDA,
                LocalDate.parse("2026-11-25"), LocalTime.parse("08:00"), "salida"))
                .hasMessage("No se puede poner un fichaje en el futuro.");
        assertThat(fichajes.count()).isEqualTo(1);
    }

    @Test
    void unaHoraQueNoExisteSeRechazaYUnaRepetidaSeAvisa() { // RN-06
        reloj.fijar(Instant.parse("2026-11-01T10:00:00Z"));
        guardar(TipoFichaje.ENTRADA, "2026-03-28T21:00:00Z");   // sáb 28/03 22:00
        guardar(TipoFichaje.ENTRADA, "2026-10-24T20:00:00Z");   // sáb 24/10 22:00

        assertThatThrownBy(() -> servicio.anadir(empresaId, adminId, luis.getId(), TipoFichaje.SALIDA,
                LocalDate.parse("2026-03-29"), LocalTime.parse("02:30"), "salida"))
                .hasMessageContaining("no existen el 29/03/2026");
        CorreccionServicio.Resultado repetida = servicio.anadir(empresaId, adminId, luis.getId(), TipoFichaje.SALIDA,
                LocalDate.parse("2026-10-25"), LocalTime.parse("02:30"), "salida").orElseThrow();

        assertThat(repetida.aviso()).get().asString().contains("se ha tomado la primera");
        assertThat(fichajes.findById(repetida.fichajeId())).get()
                .extracting(FichajeEntidad::getInstante).isEqualTo(Instant.parse("2026-10-25T00:30:00Z"));
    }

    @Test
    void avisaAlEmpleadoConElValorAnteriorElNuevoYElMotivo() { // RF-18, HU-08.1
        FichajeEntidad entrada = guardar(TipoFichaje.ENTRADA, "2026-11-23T07:05:00Z");

        servicio.cambiarHora(empresaId, adminId, entrada.getId(), LUNES, LocalTime.parse("08:00"), "Fichó tarde");

        assertThat(CanalSimulado.AVISOS).singleElement().satisfies(aviso -> {
            assertThat(aviso.empleadoId()).isEqualTo(luis.getId());
            assertThat(aviso.fichaje()).isEqualTo(TipoFichaje.ENTRADA);
            assertThat(aviso.correccion()).isEqualTo(TipoCorreccion.CAMBIAR_HORA);
            assertThat(aviso.anterior()).isEqualTo(Instant.parse("2026-11-23T07:05:00Z"));
            assertThat(aviso.nuevo()).isEqualTo(Instant.parse("2026-11-23T07:00:00Z"));
            assertThat(aviso.motivo()).isEqualTo("Fichó tarde");
        });
    }

    @Test
    void elBotTieneEnCuentaLasCorrecciones() { // D-06: las reglas usan el estado vigente
        vinculaciones.save(new VinculacionEntidad(luis.getId(), "TELEGRAM", "222", "222", "Luis P.", AHORA));
        guardar(TipoFichaje.ENTRADA, "2026-11-23T07:05:00Z");   // pendiente desde el lunes
        servicio.anadir(empresaId, adminId, luis.getId(), TipoFichaje.SALIDA, LUNES, LocalTime.parse("17:30"),
                "Olvidó la salida");

        ResultadoFichar resultado = fichar.fichar("TELEGRAM", "222", TipoFichaje.ENTRADA, AHORA, "1");

        assertThat(((ResultadoFichar.Decidido) resultado).resultado().motivo()).isEqualTo(Motivo.ENTRADA_ACEPTADA);
    }

    @Test
    void unFichajeDeOtraEmpresaNoSeVeNiSeCorrige() { // RN-11
        long otra = datos.crearEmpresa("Panadería Atlántica");
        EmpleadoEntidad pedro = empleados.save(new EmpleadoEntidad(otra, "Pedro", "Santana", null, AHORA));
        FichajeEntidad suyo = fichajes.save(new FichajeEntidad(pedro.getId(), TipoFichaje.ENTRADA,
                Instant.parse("2026-11-23T07:00:00Z"), OrigenFichaje.BOT, AHORA));

        assertThat(servicio.historial(empresaId, suyo.getId())).isEmpty();
        assertThat(servicio.anular(empresaId, adminId, suyo.getId(), "no")).isEmpty();
        assertThat(servicio.anadir(empresaId, adminId, pedro.getId(), TipoFichaje.SALIDA, LUNES,
                LocalTime.parse("15:00"), "no")).isEmpty();
        assertThat(datos.jdbc().queryForObject("SELECT COUNT(*) FROM correccion", Long.class)).isZero();
    }

    private Tramo tramoDelLunes() {
        return consultas.semana(luis.getId()).jornadas().getFirst().tramos().getFirst();
    }

    private FichajeEntidad guardar(TipoFichaje tipo, String instante) {
        Instant hora = Instant.parse(instante);
        return fichajes.save(new FichajeEntidad(luis.getId(), tipo, hora, OrigenFichaje.BOT, hora));
    }
}
