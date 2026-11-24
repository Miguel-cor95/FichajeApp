package es.fichajeapp.infraestructura.persistencia;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import org.hibernate.annotations.Immutable;

/** Acción de un administrador: quién hizo qué y cuándo (RF-22, P2). */
@Entity
@Immutable
@Table(name = "accion_admin")
public class AccionAdminEntidad {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "administrador_id", nullable = false)
    private Long administradorId;

    @Column(nullable = false, length = 50)
    private String accion;

    @Column(nullable = false, length = 50)
    private String elemento;

    @Column(name = "elemento_id")
    private Long elementoId;

    @Column(name = "realizada_en", nullable = false)
    private Instant realizadaEn;

    protected AccionAdminEntidad() {
    }

    public AccionAdminEntidad(Long administradorId, String accion, String elemento,
            Long elementoId, Instant realizadaEn) {
        this.administradorId = administradorId;
        this.accion = accion;
        this.elemento = elemento;
        this.elementoId = elementoId;
        this.realizadaEn = realizadaEn;
    }

    public Long getId() {
        return id;
    }

    public Long getAdministradorId() {
        return administradorId;
    }

    public String getAccion() {
        return accion;
    }

    public String getElemento() {
        return elemento;
    }

    public Long getElementoId() {
        return elementoId;
    }

    public Instant getRealizadaEn() {
        return realizadaEn;
    }
}
