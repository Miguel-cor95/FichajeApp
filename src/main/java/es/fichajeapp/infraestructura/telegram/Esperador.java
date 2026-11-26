package es.fichajeapp.infraestructura.telegram;

import java.time.Duration;

/** Espera entre reintentos. Las pruebas lo sustituyen para no esperar de verdad. */
@FunctionalInterface
interface Esperador {

    void esperar(Duration tiempo);

    /** Espera de verdad. Si paran la aplicación mientras espera, deja de esperar. */
    static Esperador real() {
        return tiempo -> {
            try {
                Thread.sleep(tiempo);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        };
    }
}
