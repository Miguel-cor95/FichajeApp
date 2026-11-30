package es.fichajeapp.infraestructura.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import es.fichajeapp.aplicacion.DatosEmpleado;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;

/** Formulario de alta y edición de un empleado. Los límites son los de las columnas. */
public class EmpleadoFormulario {

    @NotBlank(message = "Escribe el nombre.")
    @Size(max = 100, message = "Máximo 100 caracteres.")
    private String nombre;

    @NotBlank(message = "Escribe los apellidos.")
    @Size(max = 150, message = "Máximo 150 caracteres.")
    private String apellidos;

    @Size(max = 50, message = "Máximo 50 caracteres.")
    private String identificadorInterno;

    public static EmpleadoFormulario de(EmpleadoEntidad empleado) {
        EmpleadoFormulario formulario = new EmpleadoFormulario();
        formulario.nombre = empleado.getNombre();
        formulario.apellidos = empleado.getApellidos();
        formulario.identificadorInterno = empleado.getIdentificadorInterno();
        return formulario;
    }

    public DatosEmpleado datos() {
        return new DatosEmpleado(nombre, apellidos, identificadorInterno);
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public String getApellidos() {
        return apellidos;
    }

    public void setApellidos(String apellidos) {
        this.apellidos = apellidos;
    }

    public String getIdentificadorInterno() {
        return identificadorInterno;
    }

    public void setIdentificadorInterno(String identificadorInterno) {
        this.identificadorInterno = identificadorInterno;
    }
}
