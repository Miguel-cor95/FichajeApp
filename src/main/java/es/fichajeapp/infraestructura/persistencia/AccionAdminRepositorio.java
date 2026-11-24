package es.fichajeapp.infraestructura.persistencia;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AccionAdminRepositorio extends JpaRepository<AccionAdminEntidad, Long> {
}
