package es.fichajeapp.aplicacion;

import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;

import es.fichajeapp.dominio.fichaje.EstadoTramo;
import es.fichajeapp.dominio.fichaje.Jornada;
import es.fichajeapp.dominio.fichaje.Tramo;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;

/**
 * Listado de fichajes del panel (RF-12, RF-13, HU-05): un bloque por empleado con sus
 * jornadas entre dos fechas, y los tramos pendientes de salida que no se ven en pantalla.
 */
public record ListadoFichajes(LocalDate desde, LocalDate hasta, ZoneId zona, List<Bloque> bloques,
        List<Pendiente> pendientesFuera, Set<Long> corregidos) {

    /** Si algún fichaje del tramo tiene correcciones: se marca «(corregido)» (RN-09). */
    public boolean corregido(Tramo tramo) {
        return corregidos.contains(tramo.entrada().id())
                || tramo.salida().map(s -> corregidos.contains(s.id())).orElse(false);
    }

    /** Las jornadas de un empleado que tienen algún tramo entre las dos fechas. */
    public record Bloque(EmpleadoEntidad empleado, List<Jornada> jornadas) {

        public Duration total() {
            return jornadas.stream().map(Jornada::total).reduce(Duration.ZERO, Duration::plus);
        }

        public boolean totalProvisional() {
            return jornadas.stream().anyMatch(Jornada::totalProvisional);
        }

        public String nombreCompleto() {
            return empleado.getNombre() + " " + empleado.getApellidos();
        }
    }

    /** Un tramo pendiente de salida, con el día al que pertenece (HU-05.4). */
    public record Pendiente(EmpleadoEntidad empleado, LocalDate fecha, Tramo tramo) {

        public String nombreCompleto() {
            return empleado.getNombre() + " " + empleado.getApellidos();
        }
    }

    static boolean pendiente(Tramo tramo) {
        return tramo.estado() == EstadoTramo.PENDIENTE_DE_SALIDA;
    }
}
