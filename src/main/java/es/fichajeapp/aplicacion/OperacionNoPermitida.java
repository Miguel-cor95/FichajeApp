package es.fichajeapp.aplicacion;

/** Una acción del panel que no se puede hacer en la situación actual, con un mensaje para el usuario. */
public class OperacionNoPermitida extends RuntimeException {

    public OperacionNoPermitida(String mensaje) {
        super(mensaje);
    }
}
