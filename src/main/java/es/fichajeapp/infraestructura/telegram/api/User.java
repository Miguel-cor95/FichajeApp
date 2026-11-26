package es.fichajeapp.infraestructura.telegram.api;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

/** Cuenta de Telegram. Se identifica por {@code id}, nunca por el alias (RN-13). */
@JsonIgnoreProperties(ignoreUnknown = true)
public record User(long id, @JsonProperty("is_bot") boolean isBot,
        @JsonProperty("first_name") String firstName, @JsonProperty("last_name") String lastName,
        String username) {

    /** Nombre que se guarda en la vinculación y se enseña en el panel. */
    public String nombreVisible() {
        return lastName == null || lastName.isBlank() ? firstName : firstName + " " + lastName;
    }
}
