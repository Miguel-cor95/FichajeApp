package es.fichajeapp.infraestructura.telegram.api;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/** Conversación. El bot solo atiende las de tipo {@code private} (RF-02). */
@JsonIgnoreProperties(ignoreUnknown = true)
public record Chat(long id, String type) {

    public boolean esPrivado() {
        return "private".equals(type);
    }
}
