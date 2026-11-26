package es.fichajeapp.infraestructura.telegram.api;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Actualización de Telegram. Solo se piden mensajes ({@code allowed_updates = ["message"]}),
 * así que el resto de campos se ignoran.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record Update(@JsonProperty("update_id") long updateId, Message message) {
}
