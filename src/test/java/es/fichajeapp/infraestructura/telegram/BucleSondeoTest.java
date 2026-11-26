package es.fichajeapp.infraestructura.telegram;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.CannotAcquireLockException;
import org.springframework.transaction.CannotCreateTransactionException;

import es.fichajeapp.infraestructura.telegram.api.Chat;
import es.fichajeapp.infraestructura.telegram.api.Message;
import es.fichajeapp.infraestructura.telegram.api.Update;
import es.fichajeapp.infraestructura.telegram.api.User;

/**
 * T-16: el bucle confirma a Telegram solo lo guardado y trata cada tipo de error como
 * dice el plan 2.5. Telegram y el bot están simulados y las esperas no esperan.
 */
class BucleSondeoTest {

    private static final Duration SONDEO = Duration.ofSeconds(50);

    private final ClienteTelegram cliente = mock(ClienteTelegram.class);
    private final BotTelegram bot = mock(BotTelegram.class);
    private final List<Duration> esperas = new ArrayList<>();
    private BucleSondeo bucle;

    @BeforeEach
    void preparar() {
        bucle = new BucleSondeo(cliente, bot, SONDEO, esperas::add);
    }

    @Test
    void atiendeEnOrdenRespondeYConfirmaLoGuardado() {
        Update primero = mensaje(10, "Entrada");
        Update segundo = mensaje(11, "Hoy");
        when(cliente.getUpdates(0, SONDEO)).thenReturn(List.of(primero, segundo));
        when(bot.procesar(primero)).thenReturn(respuesta("Entrada registrada a las 08:02."));
        when(bot.procesar(segundo)).thenReturn(Optional.empty());   // duplicado: no se responde

        assertThat(bucle.vuelta()).isTrue();

        verify(cliente).enviarMensaje(555L, "Entrada registrada a las 08:02.", TecladoFichaje.TECLADO);
        verify(cliente, times(1)).enviarMensaje(anyLong(), anyString(), any());
        assertThat(bucle.offset()).isEqualTo(12);   // la siguiente vuelta confirma los dos

        when(cliente.getUpdates(12, SONDEO)).thenReturn(List.of());
        bucle.vuelta();
        verify(cliente).getUpdates(12, SONDEO);
    }

    @Test
    void siFallaElGuardadoNoAvanzaYVuelveAPedirElMismoMensaje() { // RN-03, plan 2.5
        Update primero = mensaje(10, "Entrada");
        Update segundo = mensaje(11, "Salida");
        Update tercero = mensaje(12, "Hoy");
        when(cliente.getUpdates(0, SONDEO)).thenReturn(List.of(primero, segundo, tercero));
        when(bot.procesar(primero)).thenReturn(respuesta("ok"));
        when(bot.procesar(segundo)).thenThrow(new CannotCreateTransactionException("MySQL parado"));

        bucle.vuelta();

        assertThat(bucle.offset()).isEqualTo(11);   // el 11 sigue pendiente en Telegram
        verify(bot, never()).procesar(tercero);     // no se salta el orden
        verify(cliente, times(1)).enviarMensaje(anyLong(), anyString(), any());
        assertThat(esperas).containsExactly(Duration.ofSeconds(1));
    }

    @Test
    void lasEsperasTrasErroresPasajerosCrecenHastaTreintaSegundos() {
        Update mensaje = mensaje(10, "Entrada");
        when(cliente.getUpdates(0, SONDEO)).thenReturn(List.of(mensaje));
        when(bot.procesar(mensaje)).thenThrow(new CannotAcquireLockException("bloqueo"));

        for (int i = 0; i < 7; i++) {
            bucle.vuelta();
        }

        assertThat(esperas).extracting(Duration::toSeconds).containsExactly(1L, 2L, 4L, 8L, 16L, 30L, 30L);
        assertThat(bucle.offset()).isZero();
    }

    @Test
    void unErrorPermanenteSeRespondeSeAnotaYSePasaAlSiguiente() { // RF-06, plan 2.5
        Update raro = mensaje(10, "Entrada");
        Update siguiente = mensaje(11, "Hoy");
        when(cliente.getUpdates(0, SONDEO)).thenReturn(List.of(raro, siguiente));
        when(bot.procesar(raro)).thenThrow(new IllegalStateException("fallo del código"));
        when(bot.procesar(siguiente)).thenReturn(respuesta("Hoy, mar 24/11"));

        bucle.vuelta();

        verify(cliente).enviarMensaje(555L, BotTelegram.ERROR_PERMANENTE, null);
        verify(cliente).enviarMensaje(555L, "Hoy, mar 24/11", TecladoFichaje.TECLADO);
        assertThat(bucle.offset()).isEqualTo(12);
        assertThat(esperas).isEmpty();
    }

    @Test
    void siNoSePuedeResponderSeReintentaTresVecesYSeSigue() { // excepción de RN-08
        Update primero = mensaje(10, "Entrada");
        Update segundo = mensaje(11, "Hoy");
        when(cliente.getUpdates(0, SONDEO)).thenReturn(List.of(primero, segundo));
        when(bot.procesar(any())).thenReturn(respuesta("ok"));
        doThrow(new TelegramExcepcion("sendMessage: 403 Forbidden: bot was blocked by the user", 403, null))
                .when(cliente).enviarMensaje(eq(555L), anyString(), any());

        bucle.vuelta();

        verify(cliente, times(6)).enviarMensaje(eq(555L), anyString(), any());   // 3 por mensaje
        assertThat(bucle.offset()).isEqualTo(12);   // lo guardado no se deshace
        assertThat(esperas).containsExactly(Duration.ofSeconds(2), Duration.ofSeconds(2),
                Duration.ofSeconds(2), Duration.ofSeconds(2));
    }

    @Test
    void alEnviarRespetaLaEsperaQuePideTelegram() { // 429
        Update primero = mensaje(10, "Entrada");
        when(cliente.getUpdates(0, SONDEO)).thenReturn(List.of(primero));
        when(bot.procesar(primero)).thenReturn(respuesta("ok"));
        doThrow(new TelegramExcepcion("sendMessage: 429", 429, Duration.ofSeconds(7)))
                .doNothing()
                .when(cliente).enviarMensaje(eq(555L), anyString(), any());

        bucle.vuelta();

        assertThat(esperas).containsExactly(Duration.ofSeconds(7));
        verify(cliente, times(2)).enviarMensaje(eq(555L), anyString(), any());
    }

    @Test
    void conUnTokenIncorrectoElBotSePara() { // 401
        when(cliente.getUpdates(0, SONDEO)).thenThrow(new TelegramExcepcion("getUpdates: 401 Unauthorized", 401, null));

        assertThat(bucle.vuelta()).isFalse();
    }

    @Test
    void siHayOtraCopiaDelBotEsperaTreintaSegundos() { // 409
        when(cliente.getUpdates(0, SONDEO)).thenThrow(new TelegramExcepcion("getUpdates: 409 Conflict", 409, null));

        assertThat(bucle.vuelta()).isTrue();
        assertThat(esperas).containsExactly(Duration.ofSeconds(30));
    }

    @Test
    void sinRedEsperaYReintenta() {
        when(cliente.getUpdates(0, SONDEO)).thenThrow(new TelegramExcepcion("getUpdates: sin red", null, null));

        assertThat(bucle.vuelta()).isTrue();
        assertThat(bucle.vuelta()).isTrue();
        assertThat(esperas).containsExactly(Duration.ofSeconds(1), Duration.ofSeconds(2));
    }

    @Test
    void siNoSePuedenRegistrarLosComandosElBotSigue() { // plan 7.2
        doThrow(new TelegramExcepcion("setMyCommands: sin red", null, null)).when(cliente).registrarComandos(any());

        bucle.registrarComandos();

        verify(cliente).registrarComandos(TecladoFichaje.COMANDOS);
    }

    @Test
    void distingueLosErroresPasajerosDeLosPermanentes() {
        assertThat(BucleSondeo.esPasajero(new CannotCreateTransactionException("MySQL parado"))).isTrue();
        assertThat(BucleSondeo.esPasajero(new RuntimeException(new java.sql.SQLTransientConnectionException()))).isTrue();
        assertThat(BucleSondeo.esPasajero(new IllegalStateException("fallo del código"))).isFalse();
    }

    private static Update mensaje(long updateId, String texto) {
        return new Update(updateId, new Message(1, new User(555L, false, "Ana", null, null),
                new Chat(555L, "private"), 1795503720L, texto));
    }

    private static Optional<MensajeSaliente> respuesta(String texto) {
        return Optional.of(new MensajeSaliente(555L, texto, TecladoFichaje.TECLADO));
    }
}
