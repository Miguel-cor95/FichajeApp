package es.fichajeapp.aplicacion;

import java.time.Instant;

import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.VinculacionEntidad;

/**
 * Un empleado con la situación de su cuenta de Telegram, para la lista y la ficha del
 * panel (RF-10, RF-21).
 *
 * @param vinculacion    la vinculación activa, o {@code null}
 * @param codigoCaducaEn caducidad del código pendiente, o {@code null} si no hay ninguno
 */
public record FichaEmpleado(EmpleadoEntidad empleado, VinculacionEntidad vinculacion, Instant codigoCaducaEn) {

    public boolean vinculado() {
        return vinculacion != null;
    }

    public boolean codigoPendiente() {
        return codigoCaducaEn != null;
    }

    public String nombreCompleto() {
        return empleado.getNombre() + " " + empleado.getApellidos();
    }
}
