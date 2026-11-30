package es.fichajeapp.infraestructura.telegram;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import es.fichajeapp.dominio.vinculacion.GeneradorCodigo;
import es.fichajeapp.infraestructura.persistencia.CodigoVinculacionEntidad;
import es.fichajeapp.infraestructura.persistencia.CodigoVinculacionRepositorio;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpleadoRepositorio;
import es.fichajeapp.infraestructura.persistencia.FichajeRepositorio;
import es.fichajeapp.infraestructura.persistencia.VinculacionEntidad;
import es.fichajeapp.infraestructura.persistencia.VinculacionRepositorio;
import es.fichajeapp.infraestructura.telegram.api.Chat;
import es.fichajeapp.infraestructura.telegram.api.Message;
import es.fichajeapp.infraestructura.telegram.api.Update;
import es.fichajeapp.infraestructura.telegram.api.User;
import es.fichajeapp.soporte.DatosPrueba;
import es.fichajeapp.soporte.RelojPrueba;

/**
 * T-20 y T-21: una prueba por fila de las tablas del plan 7.4 a 7.6, con los servicios y
 * MySQL reales. Solo se simula Telegram: se construye el mensaje y se mira la respuesta
 * que habría que enviar. El martes 24/11/2026; horas de Madrid (UTC+1).
 */
@SpringBootTest
@ActiveProfiles("test")
class BotTelegramIT {

    private static final long ANA = 111L;
    private static final Instant AHORA = Instant.parse("2026-11-24T19:00:00Z");   // mar 20:00

    @Autowired BotTelegram bot;
    @Autowired DatosPrueba datos;
    @Autowired RelojPrueba reloj;
    @Autowired EmpleadoRepositorio empleados;
    @Autowired VinculacionRepositorio vinculaciones;
    @Autowired CodigoVinculacionRepositorio codigos;
    @Autowired FichajeRepositorio fichajes;
    @Autowired es.fichajeapp.aplicacion.CorreccionServicio correcciones;

    long adminId;
    EmpleadoEntidad ana;
    long siguienteUpdate = 1000;

    @BeforeEach
    void preparar() {
        datos.limpiar();
        long empresaId = datos.crearEmpresa("Talleres Norte");
        adminId = datos.crearAdministrador(empresaId, "marta");
        ana = empleados.save(new EmpleadoEntidad(empresaId, "Ana", "López", null, AHORA));
        reloj.fijar(AHORA);
    }

    @AfterEach
    void soltarReloj() {
        reloj.soltar();
    }

    // --- Vinculación (plan 7.4) ---

    @Test
    void conUnCodigoValidoSaludaAvisaDeLaPrivacidadYEnseñaLosBotones() { // HU-01.1
        codigo("K7M2QX9P");

        MensajeSaliente respuesta = respuesta(privado(ANA, "/start K7M2QX9P"));

        assertThat(respuesta.chatId()).isEqualTo(ANA);
        assertThat(respuesta.texto()).startsWith("Hola, Ana. Tu cuenta ya está vinculada a Talleres Norte.")
                .contains("No guarda tu teléfono ni tu ubicación");
        assertThat(respuesta.teclado()).isEqualTo(TecladoFichaje.TECLADO);
    }

    @Test
    void siElNombreDeLaEmpresaAcabaEnPuntoNoSaleDosVeces() { // HU-01.1, prueba en el móvil del 26/11
        long empresaId = datos.crearEmpresa("Talleres Sur S.L.");
        long otroAdmin = datos.crearAdministrador(empresaId, "pepe");
        EmpleadoEntidad luis = empleados.save(new EmpleadoEntidad(empresaId, "Luis", "Gómez", null, AHORA));
        codigos.save(new CodigoVinculacionEntidad(luis.getId(), GeneradorCodigo.hash("ABCD2345"), otroAdmin, AHORA,
                AHORA.plus(Duration.ofHours(24))));

        assertThat(respuesta(privado(222L, "ABCD2345")).texto())
                .startsWith("Hola, Luis. Tu cuenta ya está vinculada a Talleres Sur S.L. Usa los botones");
    }

    @Test
    void unCodigoNoValidoNoDiceElMotivo() { // HU-01.2
        assertThat(respuesta(privado(ANA, "ABCD-2345")).texto()).isEqualTo(BotTelegram.CODIGO_NO_VALIDO);
    }

    @Test
    void alQuintoFalloDiceQueSonDemasiadosIntentos() { // HU-01.5
        for (int i = 0; i < 4; i++) {
            respuesta(privado(ANA, "ABCD2345"));
        }
        assertThat(respuesta(privado(ANA, "ABCD2345")).texto()).isEqualTo(BotTelegram.DEMASIADOS_INTENTOS);
    }

    @Test
    void unaCuentaVinculadaQueEnviaUnCodigoNoLoGasta() { // HU-01.4
        vincularAna();
        codigo("ABCD2345");

        assertThat(respuesta(privado(ANA, "ABCD2345")).texto())
                .isEqualTo("Esta cuenta ya está vinculada a Ana López. Si no eres tú, pide a tu responsable que la desvincule.");
    }

    @Test
    void sinVincularSeLeExplicaComoVincularse() { // HU-01.6, RF-03
        MensajeSaliente respuesta = respuesta(privado(ANA, "hola"));

        assertThat(respuesta.texto()).isEqualTo(BotTelegram.COMO_VINCULARSE);
        assertThat(respuesta.teclado()).isNull();
        assertThat(respuesta(privado(ANA, "Entrada")).texto()).isEqualTo(BotTelegram.COMO_VINCULARSE);
        assertThat(fichajes.count()).isZero();
    }

    @Test
    void unaCuentaDesvinculadaNoFichaYSeLeQuitaElTeclado() { // HU-02.8, RN-14
        VinculacionEntidad vinculacion = vincularAna();
        vinculacion.desvincular(adminId, AHORA);
        vinculaciones.save(vinculacion);

        MensajeSaliente respuesta = respuesta(privado(ANA, "Entrada"));

        assertThat(respuesta.texto()).isEqualTo(BotTelegram.DESVINCULADA);
        assertThat(respuesta.teclado()).isEqualTo(TecladoFichaje.QUITAR);
        assertThat(fichajes.count()).isZero();
    }

    @Test
    void enUnGrupoSoloRespondeQueFuncionaEnPrivado() { // HU-01.3, RF-02
        vincularAna();
        Update enGrupo = actualizacion(new Message(1, usuario(ANA), new Chat(-100200L, "group"),
                AHORA.getEpochSecond(), "/entrada@FichajeAppBot"));

        MensajeSaliente respuesta = respuesta(enGrupo);

        assertThat(respuesta.chatId()).isEqualTo(-100200L);
        assertThat(respuesta.texto()).isEqualTo(BotTelegram.SOLO_PRIVADO);
        assertThat(fichajes.count()).isZero();
    }

    // --- Fichar (plan 7.5) ---

    @Test
    void entradaSinTramoAbierto() { // HU-02.1
        vincularAna();

        MensajeSaliente respuesta = respuesta(privado(ANA, "Entrada", "2026-11-24T07:02:00Z"));

        assertThat(respuesta.texto()).isEqualTo("Entrada registrada a las 08:02.");
        assertThat(respuesta.teclado()).isEqualTo(TecladoFichaje.TECLADO);
        assertThat(fichajes.findAll()).singleElement()
                .satisfies(f -> assertThat(f.getInstante()).isEqualTo(Instant.parse("2026-11-24T07:02:00Z")));
    }

    @Test
    void entradaConUnTramoPendienteDeOtroDia() { // HU-02.7
        vincularAna();
        respuesta(privado(ANA, "Entrada", "2026-11-23T07:05:00Z"));

        assertThat(respuesta(privado(ANA, "/entrada", "2026-11-24T07:02:00Z")).texto()).isEqualTo(
                "Entrada registrada a las 08:02. Ojo: el tramo del lun 23/11 desde las 08:05 sigue sin salida. "
                        + "Pide a tu responsable que lo corrija.");
    }

    @Test
    void entradaConUnTramoAbierto() { // HU-02.3
        vincularAna();
        respuesta(privado(ANA, "Entrada", "2026-11-24T07:02:00Z"));

        assertThat(respuesta(privado(ANA, "Entrada", "2026-11-24T07:30:00Z")).texto())
                .isEqualTo("Ya tienes una entrada registrada a las 08:02. No se ha registrado otra.");
    }

    @Test
    void salidaConTramoAbierto() { // HU-02.2
        vincularAna();
        respuesta(privado(ANA, "Entrada", "2026-11-24T07:02:00Z"));

        assertThat(respuesta(privado(ANA, "Salida", "2026-11-24T13:00:00Z")).texto())
                .isEqualTo("Salida registrada a las 14:00. Tramo: 5 h 58 min. Total de hoy: 5 h 58 min.");
    }

    @Test
    void laSalidaDeUnTurnoDeNocheLlevaLaFechaYElTotalDelDiaDeEntrada() { // RN-05, plan 7.5
        reloj.fijar(Instant.parse("2026-11-24T06:00:00Z"));   // mar 07:00
        vincularAna();
        respuesta(privado(ANA, "Entrada", "2026-11-23T21:00:00Z"));   // lun 22:00

        assertThat(respuesta(privado(ANA, "Salida", "2026-11-24T05:00:00Z")).texto())
                .isEqualTo("Salida registrada a las 06:00. Tramo: 8 h 00 min. Total del lun 23/11: 8 h 00 min.");
    }

    @Test
    void salidaSinTramoAbierto() { // HU-02.4
        vincularAna();
        assertThat(respuesta(privado(ANA, "Salida", "2026-11-24T07:00:00Z")).texto())
                .isEqualTo("No tienes ninguna entrada abierta. Hoy no tienes fichajes.");

        respuesta(privado(ANA, "Entrada", "2026-11-23T07:00:00Z"));
        respuesta(privado(ANA, "Salida", "2026-11-23T15:10:00Z"));
        assertThat(respuesta(privado(ANA, "Salida", "2026-11-24T08:00:00Z")).texto())
                .isEqualTo("No tienes ninguna entrada abierta. Tu última salida fue el lun 23/11 a las 16:10.");
    }

    @Test
    void salidaConSoloUnTramoPendiente() { // HU-09.2
        vincularAna();
        respuesta(privado(ANA, "Entrada", "2026-11-23T07:05:00Z"));

        assertThat(respuesta(privado(ANA, "Salida", "2026-11-24T08:00:00Z")).texto()).isEqualTo(
                "Tu entrada del lun 23/11 a las 08:05 lleva más de 16 horas abierta. "
                        + "Esa salida la tiene que corregir tu responsable.");
    }

    @Test
    void unEmpleadoDeBajaNoFichaPeroPuedeConsultar() { // HU-02.8, P-16
        vincularAna();
        ana.darDeBaja(AHORA);
        empleados.save(ana);

        assertThat(respuesta(privado(ANA, "Entrada")).texto()).isEqualTo(BotTelegram.DE_BAJA);
        assertThat(respuesta(privado(ANA, "Hoy")).texto()).startsWith("Hoy, mar 24/11");
        assertThat(fichajes.count()).isZero();
    }

    @Test
    void elMismoMensajeDosVecesSeAtiendeYSeRespondeUnaSolaVez() { // HU-02.5, RN-03, D-16
        vincularAna();
        Update entrada = privado(ANA, "Entrada", "2026-11-24T07:02:00Z");
        Update hoy = privado(ANA, "Hoy");

        assertThat(bot.procesar(entrada)).isPresent();
        assertThat(bot.procesar(entrada)).isEmpty();
        assertThat(bot.procesar(hoy)).isPresent();
        assertThat(bot.procesar(hoy)).isEmpty();
        assertThat(fichajes.count()).isEqualTo(1);
    }

    // --- Consultas (plan 7.6) y ayuda (7.8) ---

    @Test
    void hoyConUnTramoEnCurso() { // HU-03.1
        reloj.fijar(Instant.parse("2026-11-24T15:12:00Z"));   // 16:12
        vincularAna();
        respuesta(privado(ANA, "Entrada", "2026-11-24T07:02:00Z"));
        respuesta(privado(ANA, "Salida", "2026-11-24T13:00:00Z"));
        respuesta(privado(ANA, "Entrada", "2026-11-24T14:00:00Z"));

        assertThat(respuesta(privado(ANA, "/hoy")).texto()).isEqualTo("""
                Hoy, mar 24/11
                08:02 – 14:00   5 h 58 min
                en curso desde las 15:00   1 h 12 min
                Total: 7 h 10 min (provisional, hasta las 16:12)""");
    }

    @Test
    void hoySinFichajes() {
        vincularAna();
        assertThat(respuesta(privado(ANA, "Hoy")).texto()).isEqualTo("Hoy, mar 24/11\nHoy no tienes fichajes.");
    }

    @Test
    void semanaConUnDiaProvisionalYUnoPendiente() { // HU-03.2, HU-03.3
        reloj.fijar(Instant.parse("2026-11-25T09:00:00Z"));   // mié 10:00
        vincularAna();
        respuesta(privado(ANA, "Entrada", "2026-11-23T07:05:00Z"));   // lun 08:05, sin salida
        respuesta(privado(ANA, "Entrada", "2026-11-24T07:00:00Z"));   // mar 08:00
        respuesta(privado(ANA, "Salida", "2026-11-24T14:10:00Z"));    // mar 15:10
        respuesta(privado(ANA, "Entrada", "2026-11-25T08:00:00Z"));   // mié 09:00, en curso

        assertThat(respuesta(privado(ANA, "Semana")).texto()).isEqualTo("""
                Semana del lun 23/11 al dom 29/11
                lun 23/11   0 h 00 min (pendiente de salida)
                mar 24/11   7 h 10 min
                mié 25/11   1 h 00 min (provisional)
                jue 26/11   —
                vie 27/11   —
                sáb 28/11   —
                dom 29/11   —
                Total: 8 h 10 min (provisional)""");
    }

    @Test
    void ayudaSaludoYMensajesQueNoSeEntienden() { // RF-03, plan 7.8
        vincularAna();

        assertThat(respuesta(privado(ANA, "/ayuda")).texto()).isEqualTo(BotTelegram.AYUDA);
        assertThat(respuesta(privado(ANA, "/start")).texto())
                .isEqualTo("Hola, Ana. Usa los botones para fichar la entrada y la salida.");
        MensajeSaliente noEntendido = respuesta(privado(ANA, "¿qué tal?"));
        assertThat(noEntendido.texto()).startsWith("No te he entendido.").endsWith(BotTelegram.AYUDA);
        assertThat(noEntendido.teclado()).isEqualTo(TecladoFichaje.TECLADO);
    }

    @Test
    void unaPegatinaNoSeEntiende() {
        vincularAna();
        assertThat(respuesta(privado(ANA, null)).texto()).isEqualTo(BotTelegram.NO_ENTENDIDO);
    }

    @Test
    void historialConLosDiasConFichajesYLosCorregidosMarcados() { // HU-08.2, RF-19
        vincularAna();
        respuesta(privado(ANA, "Entrada", "2026-10-20T07:00:00Z"));   // hace más de 30 días: no sale
        respuesta(privado(ANA, "Salida", "2026-10-20T15:00:00Z"));
        respuesta(privado(ANA, "Entrada", "2026-11-23T07:05:00Z"));   // lun 08:05, pendiente
        respuesta(privado(ANA, "Entrada", "2026-11-24T07:00:00Z"));   // mar 08:00
        respuesta(privado(ANA, "Salida", "2026-11-24T14:10:00Z"));    // mar 15:10
        long salidaMartes = fichajes.findAll().stream().mapToLong(f -> f.getId()).max().orElseThrow();
        correcciones.cambiarHora(ana.getEmpresaId(), adminId, salidaMartes, java.time.LocalDate.parse("2026-11-24"),
                java.time.LocalTime.parse("16:10"), "Salió más tarde");

        assertThat(respuesta(privado(ANA, "/historial")).texto()).isEqualTo("""
                Últimos 30 días, del lun 26/10 al mar 24/11
                lun 23/11   0 h 00 min (pendiente de salida)
                mar 24/11   8 h 10 min (corregido)
                Total: 8 h 10 min""");
    }

    @Test
    void historialSinFichajes() {
        vincularAna();
        assertThat(respuesta(privado(ANA, "/historial")).texto())
                .isEqualTo("Últimos 30 días, del lun 26/10 al mar 24/11\nNo tienes fichajes en estos días.");
    }

    // --- Ayudas de la prueba ---

    private MensajeSaliente respuesta(Update update) {
        Optional<MensajeSaliente> respuesta = bot.procesar(update);
        assertThat(respuesta).isPresent();
        return respuesta.get();
    }

    private Update privado(long cuenta, String texto) {
        return privado(cuenta, texto, reloj.instant().toString());
    }

    private Update privado(long cuenta, String texto, String enviado) {
        return actualizacion(new Message(1, usuario(cuenta), new Chat(cuenta, "private"),
                Instant.parse(enviado).getEpochSecond(), texto));
    }

    private Update actualizacion(Message mensaje) {
        return new Update(siguienteUpdate++, mensaje);
    }

    private static User usuario(long cuenta) {
        return new User(cuenta, false, "Ana", "L.", null);
    }

    private VinculacionEntidad vincularAna() {
        return vinculaciones.save(new VinculacionEntidad(ana.getId(), VinculacionEntidad.CANAL_TELEGRAM,
                String.valueOf(ANA), String.valueOf(ANA), "Ana L.", AHORA));
    }

    private void codigo(String codigo) {
        codigos.save(new CodigoVinculacionEntidad(ana.getId(), GeneradorCodigo.hash(codigo), adminId, AHORA,
                AHORA.plus(Duration.ofHours(24))));
    }
}
