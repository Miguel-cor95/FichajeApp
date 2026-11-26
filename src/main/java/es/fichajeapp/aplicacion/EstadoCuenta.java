package es.fichajeapp.aplicacion;

/** Situación de una cuenta de un canal de mensajería respecto a la vinculación (plan 7.3). */
public sealed interface EstadoCuenta {

    /** Nunca se ha vinculado: se le explica cómo hacerlo (HU-01.6). */
    record SinVincular() implements EstadoCuenta {
    }

    /** Estuvo vinculada y se desvinculó (HU-02.8, RN-14). */
    record Desvinculada() implements EstadoCuenta {
    }

    /** Vinculación activa. Un empleado de baja puede consultar pero no fichar (P-16). */
    record Vinculada(long empleadoId, String nombre, String apellidos, boolean deBaja) implements EstadoCuenta {

        public String nombreCompleto() {
            return nombre + " " + apellidos;
        }
    }
}
