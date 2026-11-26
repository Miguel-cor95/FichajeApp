package es.fichajeapp.infraestructura.telegram;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.catchThrowableOfType;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.io.IOException;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import es.fichajeapp.infraestructura.telegram.api.Comando;
import es.fichajeapp.infraestructura.telegram.api.Message;
import es.fichajeapp.infraestructura.telegram.api.Update;

/** T-14 y T-15: lectura de la API de Telegram y errores sin el token (const. XIII). */
class ClienteTelegramTest {

    private static final String TOKEN = "123456789:AAFalsoTokenDePruebaNoVale_xyz";
    private static final String URL = "https://api.telegram.org/bot" + TOKEN;

    private MockRestServiceServer telegram;
    private ClienteTelegram cliente;

    @BeforeEach
    void preparar() {
        RestClient.Builder builder = RestClient.builder();
        telegram = MockRestServiceServer.bindTo(builder).build();
        cliente = new ClienteTelegram(builder, "https://api.telegram.org", TOKEN);
    }

    @Test
    void leeLasActualizacionesDeUnJsonRealDeEjemplo() { // T-14
        telegram.expect(requestTo(URL + "/getUpdates"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(content().json("{\"offset\": 873214560, \"timeout\": 50, \"allowed_updates\": [\"message\"]}"))
                .andRespond(withSuccess(new ClassPathResource("telegram/getUpdates.json"), MediaType.APPLICATION_JSON));

        List<Update> actualizaciones = cliente.getUpdates(873214560L, Duration.ofSeconds(50));

        assertThat(actualizaciones).hasSize(3);
        Message entrada = actualizaciones.getFirst().message();
        assertThat(actualizaciones.getFirst().updateId()).isEqualTo(873214560L);
        assertThat(entrada.text()).isEqualTo("Entrada");
        assertThat(entrada.instante()).isEqualTo(Instant.parse("2026-11-24T07:02:00Z"));   // 08:02 en Madrid
        assertThat(entrada.chat().esPrivado()).isTrue();
        assertThat(entrada.from().id()).isEqualTo(1234567890L);
        assertThat(entrada.from().nombreVisible()).isEqualTo("Ana López");
        assertThat(actualizaciones.get(1).message().from().nombreVisible()).isEqualTo("Ana");
        assertThat(actualizaciones.get(2).message().text()).isNull();   // una pegatina
        telegram.verify();
    }

    @Test
    void enviaTextoPlanoConElTecladoFijo() { // D-14, D-15
        telegram.expect(requestTo(URL + "/sendMessage"))
                .andExpect(content().json("""
                        {"chat_id": 1234567890, "text": "Entrada registrada a las 08:02.",
                         "reply_markup": {"keyboard": [[{"text": "Entrada"}, {"text": "Salida"}],
                                                       [{"text": "Hoy"}, {"text": "Semana"}]],
                                          "is_persistent": true, "resize_keyboard": true}}
                        """, true))
                .andRespond(withSuccess("{\"ok\": true, \"result\": {}}", MediaType.APPLICATION_JSON));

        cliente.enviarMensaje(1234567890L, "Entrada registrada a las 08:02.", TecladoFichaje.TECLADO);

        telegram.verify();
    }

    @Test
    void registraLosComandosDelMenu() { // plan 7.2
        telegram.expect(requestTo(URL + "/setMyCommands"))
                .andExpect(content().json("{\"commands\": [{\"command\": \"hoy\", \"description\": \"Tus horas de hoy\"}]}"))
                .andRespond(withSuccess("{\"ok\": true, \"result\": true}", MediaType.APPLICATION_JSON));

        cliente.registrarComandos(List.of(new Comando("hoy", "Tus horas de hoy")));

        telegram.verify();
    }

    @Test
    void unFalloDeRedNoEnseñaElToken() { // const. XIII
        telegram.expect(requestTo(URL + "/getUpdates"))
                .andRespond(withException(new IOException("Connection refused")));

        TelegramExcepcion error = catchThrowableOfType(TelegramExcepcion.class,
                () -> cliente.getUpdates(0, Duration.ofSeconds(50)));

        assertThat(error.getMessage()).doesNotContain(TOKEN).contains("***").contains("Connection refused");
        assertThat(error.getCause()).isNull();
        assertThat(error.codigo()).isEmpty();
    }

    @Test
    void unErrorDeTelegramNoEnseñaElTokenYTraeSuCodigo() { // plan 2.5, const. XIII
        telegram.expect(requestTo(URL + "/getUpdates"))
                .andRespond(withStatus(HttpStatus.UNAUTHORIZED).contentType(MediaType.APPLICATION_JSON)
                        .body("{\"ok\": false, \"error_code\": 401, \"description\": \"Unauthorized\"}"));

        assertThatThrownBy(() -> cliente.getUpdates(0, Duration.ofSeconds(50)))
                .isInstanceOfSatisfying(TelegramExcepcion.class, error -> {
                    assertThat(error.codigo()).contains(401);
                    assertThat(error.getMessage()).doesNotContain(TOKEN);
                });
    }

    @Test
    void unDemasiadasPeticionesTraeLaEsperaQuePideTelegram() { // plan 2.5
        telegram.expect(requestTo(URL + "/sendMessage"))
                .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS).contentType(MediaType.APPLICATION_JSON)
                        .body("""
                                {"ok": false, "error_code": 429,
                                 "description": "Too Many Requests: retry after 7",
                                 "parameters": {"retry_after": 7}}
                                """));

        TelegramExcepcion error = catchThrowableOfType(TelegramExcepcion.class,
                () -> cliente.enviarMensaje(1, "hola", null));

        assertThat(error.codigo()).contains(429);
        assertThat(error.reintentarEn()).contains(Duration.ofSeconds(7));
    }

    @Test
    void sinTokenNoArranca() {
        assertThatThrownBy(() -> new ClienteTelegram(RestClient.builder(), "https://api.telegram.org", " "))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("TELEGRAM_BOT_TOKEN");
    }
}
