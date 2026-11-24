package es.fichajeapp.infraestructura.persistencia;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MensajeProcesadoRepositorio
        extends JpaRepository<MensajeProcesadoEntidad, MensajeProcesadoEntidad.Clave> {
}
