package es.fichajeapp.dominio.fichaje;

import java.time.Instant;
import java.util.Optional;

/** El motivo y la hora que necesita el canal para responder al empleado. */
public record ResultadoFichaje(Motivo motivo, Optional<Instant> horaInformativa) {

    public enum Motivo {
        ENTRADA_ACEPTADA(true),
        ENTRADA_CON_TRAMO_PENDIENTE(true),
        SALIDA_ACEPTADA(true),
        DOBLE_ENTRADA(false),
        SALIDA_SIN_ENTRADA(false),
        SALIDA_CON_TRAMO_PENDIENTE(false);

        private final boolean aceptado;

        Motivo(boolean aceptado) {
            this.aceptado = aceptado;
        }
    }

    public boolean aceptado() {
        return motivo.aceptado;
    }
}
