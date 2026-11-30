package es.fichajeapp.aplicacion;

import java.time.ZoneId;
import java.util.List;

import es.fichajeapp.dominio.fichaje.FichajeVigente;
import es.fichajeapp.dominio.fichaje.Tramo;
import es.fichajeapp.infraestructura.persistencia.CorreccionEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.FichajeEntidad;

/**
 * Un tramo con el historial de sus fichajes (RF-17, RNF-03): el original de cada uno, su
 * estado vigente y todas sus correcciones con su autor.
 *
 * @param tramo el tramo vigente, o {@code null} si sus fichajes están anulados
 */
public record HistorialTramo(EmpleadoEntidad empleado, ZoneId zona, Tramo tramo, List<Fichaje> fichajes) {

    /** @param vigente el estado vigente, o {@code null} si está anulado */
    public record Fichaje(FichajeEntidad original, FichajeVigente vigente, List<Linea> correcciones) {

        public boolean anulado() {
            return vigente == null;
        }
    }

    public record Linea(CorreccionEntidad correccion, String autor) {
    }

    public String nombreCompleto() {
        return empleado.getNombre() + " " + empleado.getApellidos();
    }

    public boolean sinSalida() {
        return tramo != null && tramo.salida().isEmpty();
    }
}
