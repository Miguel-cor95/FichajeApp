package es.fichajeapp.infraestructura.persistencia;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CorreccionRepositorio extends JpaRepository<CorreccionEntidad, Long> {

    /** Correcciones de varios fichajes, en el orden en que se hicieron (plan 3.3). */
    List<CorreccionEntidad> findByFichajeIdInOrderByRealizadaEnAscIdAsc(Collection<Long> fichajeIds);
}
