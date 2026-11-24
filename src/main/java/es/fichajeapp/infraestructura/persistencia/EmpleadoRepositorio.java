package es.fichajeapp.infraestructura.persistencia;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

/**
 * Empleados. Todo lo que usa el panel lleva la empresa del administrador: un empleado de
 * otra empresa se comporta como si no existiera (RN-11, constitución art. III).
 */
public interface EmpleadoRepositorio extends JpaRepository<EmpleadoEntidad, Long> {

    Optional<EmpleadoEntidad> findByIdAndEmpresaId(Long id, Long empresaId);

    List<EmpleadoEntidad> findByEmpresaIdOrderByApellidosAscNombreAsc(Long empresaId);

    /**
     * Bloquea la fila del empleado (SELECT ... FOR UPDATE) para que un fichaje y una
     * corrección del panel no se crucen (plan 5).
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from EmpleadoEntidad e where e.id = :id")
    Optional<EmpleadoEntidad> bloquear(@Param("id") Long id);
}
