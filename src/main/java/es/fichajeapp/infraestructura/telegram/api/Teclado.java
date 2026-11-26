package es.fichajeapp.infraestructura.telegram.api;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonProperty;

/** Lo que acompaña a un mensaje en {@code reply_markup}: un teclado fijo o quitarlo. */
public sealed interface Teclado {

    /** Botones fijos bajo el teclado (D-02, D-15). */
    record Fijo(List<List<Boton>> keyboard, @JsonProperty("is_persistent") boolean isPersistent,
            @JsonProperty("resize_keyboard") boolean resizeKeyboard) implements Teclado {
    }

    /** Quita el teclado, por ejemplo a una cuenta desvinculada (plan 7.4). */
    record Quitar(@JsonProperty("remove_keyboard") boolean removeKeyboard) implements Teclado {
    }

    record Boton(String text) {
    }
}
