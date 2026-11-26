package es.fichajeapp.dominio.vinculacion;

import java.time.Duration;
import java.time.Instant;

/**
 * Reglas del código de vinculación (RN-12): caduca, se usa una vez, generar otro anula el
 * anterior y una cuenta tiene un máximo de intentos fallidos en una ventana de tiempo.
 */
public class ReglasCodigo {

    private final Duration validez;
    private final int intentosMax;
    private final Duration ventanaIntentos;

    public ReglasCodigo(Duration validez, int intentosMax, Duration ventanaIntentos) {
        this.validez = validez;
        this.intentosMax = intentosMax;
        this.ventanaIntentos = ventanaIntentos;
    }

    public Instant caducidad(Instant generadoEn) {
        return generadoEn.plus(validez);
    }

    /** Un código vale si no ha caducado, no se ha usado y no se ha anulado. */
    public boolean valido(Instant caducaEn, Instant usadoEn, Instant anuladoEn, Instant ahora) {
        return usadoEn == null && anuladoEn == null && ahora.isBefore(caducaEn);
    }

    /** Desde cuándo se cuentan los intentos fallidos. */
    public Instant inicioVentana(Instant ahora) {
        return ahora.minus(ventanaIntentos);
    }

    /** Con el máximo de fallos en la ventana, no se comprueba ningún código más. */
    public boolean bloqueada(long fallidosEnVentana) {
        return fallidosEnVentana >= intentosMax;
    }
}
