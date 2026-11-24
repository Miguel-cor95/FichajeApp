package es.fichajeapp.infraestructura.persistencia;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AvisoTramoRepositorio extends JpaRepository<AvisoTramoEntidad, Long> {
}
