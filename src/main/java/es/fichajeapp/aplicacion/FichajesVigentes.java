package es.fichajeapp.aplicacion;

import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

import es.fichajeapp.dominio.fichaje.FichajeVigente;
import es.fichajeapp.infraestructura.persistencia.FichajeEntidad;
import es.fichajeapp.infraestructura.persistencia.FichajeRepositorio;

/**
 * Carga los fichajes de un empleado con la hora que cuenta (T-11, plan 3.3, D-06).
 *
 * <p>Un fichaje nunca se modifica: su hora vigente saldría de sus correcciones. Por ahora
 * no hay correcciones (llegan con T-32), así que vale siempre el instante original.
 */
@Component
public class FichajesVigentes {

    /** Una corrección puede mover una hora hasta otro día: se carga un día de margen. */
    static final Duration MARGEN = Duration.ofDays(1);

    private final FichajeRepositorio fichajes;

    public FichajesVigentes(FichajeRepositorio fichajes) {
        this.fichajes = fichajes;
    }

    /** Fichajes entre dos instantes, más un día de margen por cada lado. */
    public List<FichajeVigente> entre(long empleadoId, Instant desde, Instant hasta) {
        return fichajes.findByEmpleadoIdAndInstanteBetweenOrderByInstanteAsc(
                        empleadoId, desde.minus(MARGEN), hasta.plus(MARGEN))
                .stream()
                .map(FichajesVigentes::vigente)
                .toList();
    }

    /** Todos los fichajes de varios empleados, agrupados por empleado (plan D-24). */
    public Map<Long, List<FichajeVigente>> deEmpleados(Collection<Long> empleadoIds) {
        if (empleadoIds.isEmpty()) {
            return Map.of();
        }
        return fichajes.findByEmpleadoIdInOrderByInstanteAsc(empleadoIds).stream()
                .collect(Collectors.groupingBy(FichajeEntidad::getEmpleadoId,
                        Collectors.mapping(FichajesVigentes::vigente, Collectors.toList())));
    }

    static FichajeVigente vigente(FichajeEntidad fichaje) {
        return new FichajeVigente(fichaje.getId(), fichaje.getTipo(), fichaje.getInstante(),
                fichaje.getOrigen());
    }
}
