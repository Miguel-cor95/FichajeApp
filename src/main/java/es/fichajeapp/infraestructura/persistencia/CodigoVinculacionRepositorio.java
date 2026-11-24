package es.fichajeapp.infraestructura.persistencia;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CodigoVinculacionRepositorio extends JpaRepository<CodigoVinculacionEntidad, Long> {

    Optional<CodigoVinculacionEntidad> findByHashCodigo(String hashCodigo);

    /** Códigos sin usar ni anular de un empleado, para anularlos al generar otro (RN-12). */
    List<CodigoVinculacionEntidad> findByEmpleadoIdAndUsadoEnIsNullAndAnuladoEnIsNull(Long empleadoId);
}
