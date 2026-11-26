package es.fichajeapp.infraestructura.telegram.api;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

/** Envoltorio de todas las respuestas de la API: {@code ok} y el resultado o el error. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record Respuesta<T>(boolean ok, T result, String description,
        @JsonProperty("error_code") Integer errorCode, Parametros parameters) {

    /** En un 429, cuántos segundos hay que esperar antes de volver a llamar. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Parametros(@JsonProperty("retry_after") Integer retryAfter) {
    }
}
