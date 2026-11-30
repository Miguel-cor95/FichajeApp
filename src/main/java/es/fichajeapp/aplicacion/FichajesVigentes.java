package es.fichajeapp.aplicacion;

import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

import es.fichajeapp.dominio.correccion.TipoCorreccion;
import es.fichajeapp.dominio.fichaje.FichajeVigente;
import es.fichajeapp.infraestructura.persistencia.CorreccionEntidad;
import es.fichajeapp.infraestructura.persistencia.CorreccionRepositorio;
import es.fichajeapp.infraestructura.persistencia.FichajeEntidad;
import es.fichajeapp.infraestructura.persistencia.FichajeRepositorio;

/**
 * Carga los fichajes de un empleado con la hora que cuenta (T-11, plan 3.3, D-06). Un
 * fichaje nunca se modifica: su estado vigente sale de sus correcciones, en el orden en que
 * se hicieron. Sin correcciones vale su instante original; {@code CAMBIAR_HORA} pone el
 * instante nuevo de la última; {@code ANULAR} hace que deje de contar.
 */
@Component
public class FichajesVigentes {

    /** Una corrección puede mover una hora hasta otro día: se carga un día de margen. */
    static final Duration MARGEN = Duration.ofDays(1);

    private final FichajeRepositorio fichajes;
    private final CorreccionRepositorio correcciones;

    public FichajesVigentes(FichajeRepositorio fichajes, CorreccionRepositorio correcciones) {
        this.fichajes = fichajes;
        this.correcciones = correcciones;
    }

    /** Fichajes entre dos instantes, más un día de margen por cada lado. */
    public List<FichajeVigente> entre(long empleadoId, Instant desde, Instant hasta) {
        List<FichajeEntidad> originales = fichajes.findByEmpleadoIdAndInstanteBetweenOrderByInstanteAsc(
                empleadoId, desde.minus(MARGEN), hasta.plus(MARGEN));
        return aplicar(originales, correccionesDe(originales));
    }

    /** Todos los fichajes de un empleado, para validar una corrección (RN-10). */
    public List<FichajeVigente> todos(long empleadoId) {
        return deEmpleados(List.of(empleadoId)).getOrDefault(empleadoId, List.of());
    }

    /** Todos los fichajes de varios empleados, agrupados por empleado (plan D-24). */
    public Map<Long, List<FichajeVigente>> deEmpleados(Collection<Long> empleadoIds) {
        if (empleadoIds.isEmpty()) {
            return Map.of();
        }
        List<FichajeEntidad> originales = fichajes.findByEmpleadoIdInOrderByInstanteAsc(empleadoIds);
        Map<Long, List<CorreccionEntidad>> porFichaje = correccionesDe(originales);
        return originales.stream().collect(Collectors.groupingBy(FichajeEntidad::getEmpleadoId,
                Collectors.collectingAndThen(Collectors.toList(), suyos -> aplicar(suyos, porFichaje))));
    }

    /** Fichajes que tienen alguna corrección (también los añadidos al corregir), para marcarlos en el panel. */
    public Set<Long> corregidos(Collection<Long> fichajeIds) {
        if (fichajeIds.isEmpty()) {
            return Set.of();
        }
        return correcciones.findByFichajeIdInOrderByRealizadaEnAscIdAsc(fichajeIds).stream()
                .map(CorreccionEntidad::getFichajeId)
                .collect(Collectors.toSet());
    }

    /** Estado vigente de un solo fichaje; vacío si está anulado. */
    public Optional<FichajeVigente> vigente(FichajeEntidad fichaje) {
        return estado(fichaje, correccionesDe(List.of(fichaje)).getOrDefault(fichaje.getId(), List.of()));
    }

    private Map<Long, List<CorreccionEntidad>> correccionesDe(List<FichajeEntidad> originales) {
        if (originales.isEmpty()) {
            return Map.of();
        }
        return correcciones
                .findByFichajeIdInOrderByRealizadaEnAscIdAsc(originales.stream().map(FichajeEntidad::getId).toList())
                .stream()
                .collect(Collectors.groupingBy(CorreccionEntidad::getFichajeId));
    }

    private static List<FichajeVigente> aplicar(List<FichajeEntidad> originales,
            Map<Long, List<CorreccionEntidad>> porFichaje) {
        return originales.stream()
                .map(f -> estado(f, porFichaje.getOrDefault(f.getId(), List.of())))
                .flatMap(Optional::stream)
                .sorted(Comparator.comparing(FichajeVigente::instante).thenComparingLong(FichajeVigente::id))
                .toList();
    }

    static Optional<FichajeVigente> estado(FichajeEntidad fichaje, List<CorreccionEntidad> suyas) {
        Instant instante = fichaje.getInstante();
        for (CorreccionEntidad correccion : suyas) {
            if (correccion.getTipo() == TipoCorreccion.ANULAR) {
                return Optional.empty();
            }
            if (correccion.getTipo() == TipoCorreccion.CAMBIAR_HORA) {
                instante = correccion.getInstanteNuevo();
            }
        }
        return Optional.of(new FichajeVigente(fichaje.getId(), fichaje.getTipo(), instante, fichaje.getOrigen()));
    }

    static FichajeVigente original(FichajeEntidad fichaje) {
        return new FichajeVigente(fichaje.getId(), fichaje.getTipo(), fichaje.getInstante(), fichaje.getOrigen());
    }
}
