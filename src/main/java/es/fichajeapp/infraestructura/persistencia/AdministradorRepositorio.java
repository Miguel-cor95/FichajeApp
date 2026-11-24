package es.fichajeapp.infraestructura.persistencia;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AdministradorRepositorio extends JpaRepository<AdministradorEntidad, Long> {

    /** Para el inicio de sesión (RF-09). */
    Optional<AdministradorEntidad> findByUsuario(String usuario);
}
