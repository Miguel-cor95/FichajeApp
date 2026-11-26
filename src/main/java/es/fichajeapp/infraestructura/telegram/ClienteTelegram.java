package es.fichajeapp.infraestructura.telegram;

import java.time.Duration;
import java.util.List;
import java.util.Map;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;

import es.fichajeapp.infraestructura.telegram.api.Comando;
import es.fichajeapp.infraestructura.telegram.api.EnvioMensaje;
import es.fichajeapp.infraestructura.telegram.api.Respuesta;
import es.fichajeapp.infraestructura.telegram.api.Teclado;
import es.fichajeapp.infraestructura.telegram.api.Update;

/**
 * Llamadas a la API HTTP de Telegram con {@link RestClient} (D-01): {@code getUpdates},
 * {@code sendMessage} y {@code setMyCommands}.
 *
 * <p>El token va dentro de la URL y las excepciones de Spring incluyen la URL en su
 * mensaje. Por eso toda excepción se vuelve a lanzar como {@link TelegramExcepcion} con el
 * token sustituido por {@code ***} (plan 2.5, const. XIII).
 */
public class ClienteTelegram {

    private static final ParameterizedTypeReference<Respuesta<List<Update>>> ACTUALIZACIONES =
            new ParameterizedTypeReference<>() { };
    private static final ParameterizedTypeReference<Respuesta<Object>> CUALQUIERA =
            new ParameterizedTypeReference<>() { };

    private final RestClient http;
    private final String token;

    /** @param urlApi {@code https://api.telegram.org}, o la de un servidor simulado en las pruebas */
    public ClienteTelegram(RestClient.Builder builder, String urlApi, String token) {
        if (token == null || token.isBlank()) {
            throw new IllegalStateException("Falta el token del bot: ponlo en TELEGRAM_BOT_TOKEN, en el .env");
        }
        this.token = token;
        this.http = builder.baseUrl(urlApi + "/bot" + token).build();
    }

    /**
     * Pide los mensajes pendientes con long polling. Pedir con un {@code offset} confirma
     * a Telegram todos los anteriores (plan 2.5).
     */
    public List<Update> getUpdates(long offset, Duration espera) {
        List<Update> actualizaciones = llamar("getUpdates", Map.of(
                "offset", offset,
                "timeout", espera.toSeconds(),
                "allowed_updates", List.of("message")), ACTUALIZACIONES);
        return actualizaciones == null ? List.of() : actualizaciones;
    }

    /** Envía un mensaje de texto plano (D-14), con o sin teclado. */
    public void enviarMensaje(long chatId, String texto, Teclado teclado) {
        llamar("sendMessage", new EnvioMensaje(chatId, texto, teclado), CUALQUIERA);
    }

    /** Registra los comandos del menú de Telegram (plan 7.2). */
    public void registrarComandos(List<Comando> comandos) {
        llamar("setMyCommands", Map.of("commands", comandos), CUALQUIERA);
    }

    private <T> T llamar(String metodo, Object cuerpo, ParameterizedTypeReference<Respuesta<T>> tipo) {
        Respuesta<T> respuesta;
        try {
            respuesta = http.post()
                    .uri("/" + metodo)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(cuerpo)
                    // Se lee el cuerpo también en los errores: ahí vienen error_code y retry_after.
                    .exchange((peticion, res) -> res.bodyTo(tipo));
        } catch (RuntimeException e) {
            throw new TelegramExcepcion(sinToken(metodo + ": " + e.getClass().getSimpleName() + ": "
                    + e.getMessage()), null, null);
        }
        if (respuesta == null) {
            throw new TelegramExcepcion(metodo + ": respuesta vacía", null, null);
        }
        if (!respuesta.ok()) {
            Duration espera = respuesta.parameters() != null && respuesta.parameters().retryAfter() != null
                    ? Duration.ofSeconds(respuesta.parameters().retryAfter())
                    : null;
            throw new TelegramExcepcion(sinToken(metodo + ": " + respuesta.errorCode() + " "
                    + respuesta.description()), respuesta.errorCode(), espera);
        }
        return respuesta.result();
    }

    private String sinToken(String texto) {
        return texto == null ? null : texto.replace(token, "***");
    }
}
