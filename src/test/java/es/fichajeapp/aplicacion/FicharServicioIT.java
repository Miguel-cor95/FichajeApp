package es.fichajeapp.aplicacion;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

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
 * T-12: los fichajes se guardan en MySQL aplicando las reglas (punto de control del
 * 26/11). Las horas del comentario son las de Madrid (UTC+1 en noviembre).
 */
@SpringBootTest
@ActiveProfiles("test")
class FicharServicioIT {

    private static final String TELEGRAM = VinculacionEntidad.CANAL_TELEGRAM;
    private static final String CUENTA_ANA = "111";

    @Autowired FicharServicio servicio;
    @Autowired DatosPrueba datos;
    @Autowired RelojPrueba reloj;
    @Autowired EmpleadoRepositorio empleados;
    @Autowired VinculacionRepositorio vinculaciones;
    @Autowired FichajeRepositorio fichajes;

    EmpleadoEntidad ana;
    VinculacionEntidad vinculacionAna;
    int siguienteMensaje = 1;

    @BeforeEach
    void preparar() {
        datos.limpiar();
        long empresaId = datos.crearEmpresa("Talleres Norte");
        ana = empleados.save(new EmpleadoEntidad(empresaId, "Ana", "López", null, Instant.now()));
        vinculacionAna = vinculaciones.save(new VinculacionEntidad(ana.getId(), TELEGRAM, CUENTA_ANA,
                CUENTA_ANA, "Ana L.", Instant.now()));
        reloj.fijar(Instant.parse("2026-11-24T20:00:00Z"));
    }

    @AfterEach
    void soltarReloj() {
        reloj.soltar();
    }

    @Test
    void unaEntradaSeGuardaConLaHoraDelMensajeYNoLaDeProceso() { // HU-02.1, RN-07
        Instant mensaje = Instant.parse("2026-11-24T07:02:00Z");          // 08:02
        Instant procesado = Instant.parse("2026-11-24T09:30:00Z");        // la aplicación estaba parada
        reloj.fijar(procesado);

        ResultadoFichar resultado = fichar(TipoFichaje.ENTRADA, mensaje);

        assertThat(decidido(resultado).resultado().motivo()).isEqualTo(Motivo.ENTRADA_ACEPTADA);
        assertThat(fichajes.findAll()).singleElement().satisfies(fichaje -> {
            assertThat(fichaje.getEmpleadoId()).isEqualTo(ana.getId());
            assertThat(fichaje.getTipo()).isEqualTo(TipoFichaje.ENTRADA);
            assertThat(fichaje.getInstante()).isEqualTo(mensaje);
            assertThat(fichaje.getRegistradoEn()).isEqualTo(procesado);
            assertThat(fichaje.getOrigen()).isEqualTo(OrigenFichaje.BOT);
        });
    }

    @Test
    void elMismoMensajeDosVecesGuardaUnSoloFichajeYNoSeResponde() { // HU-02.5, RN-03
        Instant mensaje = Instant.parse("2026-11-24T07:02:00Z");

        ResultadoFichar primero = servicio.fichar(TELEGRAM, CUENTA_ANA, TipoFichaje.ENTRADA, mensaje, "500");
        ResultadoFichar segundo = servicio.fichar(TELEGRAM, CUENTA_ANA, TipoFichaje.ENTRADA, mensaje, "500");

        assertThat(primero).isInstanceOf(ResultadoFichar.Decidido.class);
        assertThat(segundo).isInstanceOf(ResultadoFichar.Duplicado.class);
        assertThat(fichajes.count()).isEqualTo(1);
        assertThat(mensajesAnotados()).isEqualTo(1);
    }

    @Test
    void unRechazoTambienSeAnotaYNoSeRepite() { // D-16
        fichar(TipoFichaje.SALIDA, Instant.parse("2026-11-24T07:02:00Z"));

        assertThat(fichajes.count()).isZero();
        assertThat(mensajesAnotados()).isEqualTo(1);
    }

    @Test
    void conLaAplicacionParadaSeRegistraLaPrimeraEntradaYSeRechazaLaSegunda() { // HU-02.6, RN-01
        Instant ocho = Instant.parse("2026-11-24T07:00:00Z");
        Instant ochoYCinco = Instant.parse("2026-11-24T07:05:00Z");
        reloj.fijar(Instant.parse("2026-11-24T08:00:00Z"));   // arranca a las 09:00

        ResultadoFichar primera = fichar(TipoFichaje.ENTRADA, ocho);
        ResultadoFichar segunda = fichar(TipoFichaje.ENTRADA, ochoYCinco);

        assertThat(decidido(primera).resultado().motivo()).isEqualTo(Motivo.ENTRADA_ACEPTADA);
        assertThat(decidido(segunda).resultado().motivo()).isEqualTo(Motivo.DOBLE_ENTRADA);
        assertThat(decidido(segunda).resultado().horaInformativa()).contains(ocho);
        assertThat(fichajes.findAll()).extracting(FichajeEntidad::getInstante).containsExactly(ocho);
    }

    @Test
    void unaSalidaDevuelveElTramoYElTotalDelDia() { // HU-02.2
        fichar(TipoFichaje.ENTRADA, Instant.parse("2026-11-24T07:02:00Z"));   // 08:02
        fichar(TipoFichaje.SALIDA, Instant.parse("2026-11-24T08:02:00Z"));    // 09:02
        fichar(TipoFichaje.ENTRADA, Instant.parse("2026-11-24T09:00:00Z"));   // 10:00

        ResultadoFichar.Decidido salida = decidido(
                fichar(TipoFichaje.SALIDA, Instant.parse("2026-11-24T13:58:00Z")));   // 14:58

        assertThat(salida.resultado().motivo()).isEqualTo(Motivo.SALIDA_ACEPTADA);
        assertThat(salida.tramo()).get().extracting(Tramo::duracion).isEqualTo(Duration.ofMinutes(298));
        assertThat(salida.jornada()).get().extracting(Jornada::total).isEqualTo(Duration.ofMinutes(358));
        assertThat(fichajes.count()).isEqualTo(4);
    }

    @Test
    void laSalidaDeUnTurnoDeNocheSumaEnLaJornadaDeLaEntrada() { // RN-05
        fichar(TipoFichaje.ENTRADA, Instant.parse("2026-11-23T21:00:00Z"));   // lun 22:00

        ResultadoFichar.Decidido salida = decidido(
                fichar(TipoFichaje.SALIDA, Instant.parse("2026-11-24T05:00:00Z")));   // mar 06:00

        assertThat(salida.jornada()).get().satisfies(jornada -> {
            assertThat(jornada.fecha()).isEqualTo(LocalDate.parse("2026-11-23"));
            assertThat(jornada.total()).isEqualTo(Duration.ofHours(8));
        });
    }

    @Test
    void unaSalidaSinEntradaSeRechazaConLaUltimaSalida() { // HU-02.4, RN-02
        Instant salida = Instant.parse("2026-11-24T13:00:00Z");
        fichar(TipoFichaje.ENTRADA, Instant.parse("2026-11-24T07:00:00Z"));
        fichar(TipoFichaje.SALIDA, salida);

        ResultadoFichar.Decidido repetida = decidido(
                fichar(TipoFichaje.SALIDA, Instant.parse("2026-11-24T13:01:00Z")));

        assertThat(repetida.resultado().motivo()).isEqualTo(Motivo.SALIDA_SIN_ENTRADA);
        assertThat(repetida.resultado().horaInformativa()).contains(salida);
        assertThat(fichajes.count()).isEqualTo(2);
    }

    @Test
    void unaEntradaConUnTramoPendienteSeGuardaConAviso() { // HU-02.7, RN-04
        Instant olvidada = Instant.parse("2026-11-23T07:05:00Z");             // lun 08:05
        fichar(TipoFichaje.ENTRADA, olvidada);

        ResultadoFichar.Decidido entrada = decidido(
                fichar(TipoFichaje.ENTRADA, Instant.parse("2026-11-24T07:02:00Z")));
        ResultadoFichar.Decidido salida = decidido(
                fichar(TipoFichaje.SALIDA, Instant.parse("2026-11-24T13:00:00Z")));

        assertThat(entrada.resultado().motivo()).isEqualTo(Motivo.ENTRADA_CON_TRAMO_PENDIENTE);
        assertThat(entrada.resultado().horaInformativa()).contains(olvidada);
        // La salida cierra el tramo de hoy; el de ayer sigue pendiente y no suma.
        assertThat(salida.resultado().motivo()).isEqualTo(Motivo.SALIDA_ACEPTADA);
        assertThat(salida.tramo()).get().extracting(Tramo::estado).isEqualTo(EstadoTramo.CERRADO);
        assertThat(fichajes.count()).isEqualTo(3);
    }

    @Test
    void unTramoPendienteSeRecuerdaDuranteMedioAno() { // RN-04, D-23
        Instant olvidada = Instant.parse("2026-06-01T06:00:00Z");             // hace casi seis meses
        fichar(TipoFichaje.ENTRADA, olvidada);

        ResultadoFichar.Decidido entrada = decidido(
                fichar(TipoFichaje.ENTRADA, Instant.parse("2026-11-24T07:02:00Z")));

        assertThat(entrada.resultado().motivo()).isEqualTo(Motivo.ENTRADA_CON_TRAMO_PENDIENTE);
        assertThat(entrada.resultado().horaInformativa()).contains(olvidada);
    }

    @Test
    void unTramoPendienteDeHaceMasDeMedioAnoYaNoSeRecuerda() { // D-23
        fichar(TipoFichaje.ENTRADA, Instant.parse("2026-05-01T06:00:00Z"));   // hace casi siete meses

        ResultadoFichar.Decidido entrada = decidido(
                fichar(TipoFichaje.ENTRADA, Instant.parse("2026-11-24T07:02:00Z")));

        assertThat(entrada.resultado().motivo()).isEqualTo(Motivo.ENTRADA_ACEPTADA);
        assertThat(fichajes.count()).isEqualTo(2);   // el antiguo sigue guardado
    }

    @Test
    void unaSalidaConSoloUnTramoPendienteSeRechaza() { // HU-09.2, RN-04
        fichar(TipoFichaje.ENTRADA, Instant.parse("2026-11-23T07:05:00Z"));

        ResultadoFichar.Decidido salida = decidido(
                fichar(TipoFichaje.SALIDA, Instant.parse("2026-11-24T07:05:01Z")));

        assertThat(salida.resultado().motivo()).isEqualTo(Motivo.SALIDA_CON_TRAMO_PENDIENTE);
        assertThat(fichajes.count()).isEqualTo(1);
    }

    @Test
    void unEmpleadoDeBajaNoPuedeFichar() { // HU-02.8, RN-14
        ana.darDeBaja(Instant.now());
        empleados.save(ana);

        ResultadoFichar resultado = fichar(TipoFichaje.ENTRADA, Instant.parse("2026-11-24T07:02:00Z"));

        assertThat(resultado).isInstanceOf(ResultadoFichar.DeBaja.class);
        assertThat(fichajes.count()).isZero();
        assertThat(mensajesAnotados()).isEqualTo(1);
    }

    @Test
    void unaCuentaDesvinculadaNoPuedeFichar() { // HU-02.8, RN-14
        long adminId = datos.crearAdministrador(ana.getEmpresaId(), "marta");
        vinculacionAna.desvincular(adminId, Instant.now());
        vinculaciones.save(vinculacionAna);

        ResultadoFichar resultado = fichar(TipoFichaje.ENTRADA, Instant.parse("2026-11-24T07:02:00Z"));

        assertThat(resultado).isInstanceOf(ResultadoFichar.SinVinculacion.class);
        assertThat(fichajes.count()).isZero();
    }

    @Test
    void lasReglasSoloVenLosFichajesDelEmpleado() {
        EmpleadoEntidad luis = empleados.save(
                new EmpleadoEntidad(ana.getEmpresaId(), "Luis", "Pérez", null, Instant.now()));
        vinculaciones.save(new VinculacionEntidad(luis.getId(), TELEGRAM, "222", "222", "Luis P.", Instant.now()));
        fichar(TipoFichaje.ENTRADA, Instant.parse("2026-11-24T07:00:00Z"));

        ResultadoFichar deLuis = servicio.fichar(TELEGRAM, "222", TipoFichaje.ENTRADA,
                Instant.parse("2026-11-24T07:01:00Z"), "luis-1");

        assertThat(decidido(deLuis).resultado().motivo()).isEqualTo(Motivo.ENTRADA_ACEPTADA);
    }

    private ResultadoFichar fichar(TipoFichaje tipo, Instant instante) {
        return servicio.fichar(TELEGRAM, CUENTA_ANA, tipo, instante, String.valueOf(siguienteMensaje++));
    }

    private static ResultadoFichar.Decidido decidido(ResultadoFichar resultado) {
        assertThat(resultado).isInstanceOf(ResultadoFichar.Decidido.class);
        return (ResultadoFichar.Decidido) resultado;
    }

    private long mensajesAnotados() {
        return Optional.ofNullable(datos.jdbc().queryForObject(
                "SELECT COUNT(*) FROM mensaje_procesado", Long.class)).orElse(0L);
    }
}
