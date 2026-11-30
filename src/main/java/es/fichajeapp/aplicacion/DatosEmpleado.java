package es.fichajeapp.aplicacion;

/** Datos que se piden de un empleado (P-11): nombre, apellidos y, si se usa, un identificador interno. */
public record DatosEmpleado(String nombre, String apellidos, String identificadorInterno) {

    public DatosEmpleado {
        nombre = nombre.strip();
        apellidos = apellidos.strip();
        identificadorInterno = identificadorInterno == null || identificadorInterno.isBlank()
                ? null : identificadorInterno.strip();
    }
}
