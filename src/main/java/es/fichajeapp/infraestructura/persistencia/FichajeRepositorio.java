package es.fichajeapp.infraestructura.persistencia;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface FichajeRepositorio extends JpaRepository<FichajeEntidad, Long> {

    /**
     * Fichajes de un empleado entre dos instantes, en orden. Quien llama añade un día de
     * margen por cada lado (plan 3.3).
     */
    List<FichajeEntidad> findByEmpleadoIdAndInstanteBetweenOrderByInstanteAsc(
            Long empleadoId, Instant desde, Instant hasta);

    /** Todos los fichajes de varios empleados, para buscar sus tramos pendientes (plan D-24). */
    List<FichajeEntidad> findByEmpleadoIdInOrderByInstanteAsc(Collection<Long> empleadoIds);
}
