package es.fichajeapp.infraestructura.persistencia;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface VinculacionRepositorio extends JpaRepository<VinculacionEntidad, Long> {

    /** Vinculación activa de una cuenta (como mucho una, RN-13). */
    Optional<VinculacionEntidad> findByCanalAndIdExternoAndDesvinculadaEnIsNull(String canal, String idExterno);

    /** Vinculación activa de un empleado (como mucho una). */
    Optional<VinculacionEntidad> findByEmpleadoIdAndDesvinculadaEnIsNull(Long empleadoId);

    /** Para distinguir «nunca vinculada» de «desvinculada» al responder (plan 7.4). */
    boolean existsByCanalAndIdExterno(String canal, String idExterno);
}
