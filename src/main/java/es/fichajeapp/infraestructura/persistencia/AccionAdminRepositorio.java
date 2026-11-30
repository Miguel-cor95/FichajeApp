package es.fichajeapp.infraestructura.persistencia;

import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AccionAdminRepositorio extends JpaRepository<AccionAdminEntidad, Long> {

    /** Acciones de los administradores de una empresa, de la más reciente a la más antigua (RF-22, RN-11). */
    @Query("select a from AccionAdminEntidad a where a.administradorId in "
            + "(select ad.id from AdministradorEntidad ad where ad.empresaId = :empresaId) "
            + "order by a.realizadaEn desc, a.id desc")
    List<AccionAdminEntidad> deEmpresa(@Param("empresaId") long empresaId, Pageable pagina);
}
