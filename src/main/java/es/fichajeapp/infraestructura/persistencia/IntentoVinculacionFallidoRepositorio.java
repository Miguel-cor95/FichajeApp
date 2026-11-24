package es.fichajeapp.infraestructura.persistencia;

import java.time.Instant;

import org.springframework.data.jpa.repository.JpaRepository;

public interface IntentoVinculacionFallidoRepositorio
        extends JpaRepository<IntentoVinculacionFallidoEntidad, Long> {

    /** Intentos fallidos de una cuenta desde un instante (RN-12: últimos 15 minutos). */
    long countByCanalAndIdExternoAndInstanteAfter(String canal, String idExterno, Instant desde);
}
