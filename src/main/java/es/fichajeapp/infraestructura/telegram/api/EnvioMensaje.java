package es.fichajeapp.infraestructura.telegram.api;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

/** Cuerpo de {@code sendMessage}. Sin {@code parse_mode}: siempre texto plano (D-14). */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record EnvioMensaje(@JsonProperty("chat_id") long chatId, String text,
        @JsonProperty("reply_markup") Teclado replyMarkup) {
}
