package es.fichajeapp.infraestructura.telegram.api;

import java.time.Instant;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Mensaje de Telegram. {@code date} es la hora en que Telegram lo recibió, en segundos
 * desde 1970 (RN-07). {@code text} es nulo si es una foto, un audio o una pegatina.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record Message(@JsonProperty("message_id") long messageId, User from, Chat chat, long date, String text) {

    public Instant instante() {
        return Instant.ofEpochSecond(date);
    }
}
