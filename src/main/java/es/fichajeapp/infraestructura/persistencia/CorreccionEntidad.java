package es.fichajeapp.infraestructura.persistencia;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import org.hibernate.annotations.Immutable;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import es.fichajeapp.dominio.correccion.TipoCorreccion;

/**
 * Corrección de un fichaje por un administrador, con su motivo (RF-16, RN-09). Es
 * inmutable, como el fichaje: el historial no se reescribe.
 */
@Entity
@Immutable
@Table(name = "correccion")
public class CorreccionEntidad {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "fichaje_id", nullable = false)
    private Long fichajeId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 15)
    private TipoCorreccion tipo;

    @Column(name = "instante_anterior")
    private Instant instanteAnterior;

    @Column(name = "instante_nuevo")
    private Instant instanteNuevo;

    @Column(nullable = false, length = 500)
    private String motivo;

    @Column(name = "administrador_id", nullable = false)
    private Long administradorId;

    @Column(name = "realizada_en", nullable = false)
    private Instant realizadaEn;

    protected CorreccionEntidad() {
    }

    public CorreccionEntidad(Long fichajeId, TipoCorreccion tipo, Instant instanteAnterior,
            Instant instanteNuevo, String motivo, Long administradorId, Instant realizadaEn) {
        this.fichajeId = fichajeId;
        this.tipo = tipo;
        this.instanteAnterior = instanteAnterior;
        this.instanteNuevo = instanteNuevo;
        this.motivo = motivo;
        this.administradorId = administradorId;
        this.realizadaEn = realizadaEn;
    }

    public Long getId() {
        return id;
    }

    public Long getFichajeId() {
        return fichajeId;
    }

    public TipoCorreccion getTipo() {
        return tipo;
    }

    public Instant getInstanteAnterior() {
        return instanteAnterior;
    }

    public Instant getInstanteNuevo() {
        return instanteNuevo;
    }

    public String getMotivo() {
        return motivo;
    }

    public Long getAdministradorId() {
        return administradorId;
    }

    public Instant getRealizadaEn() {
        return realizadaEn;
    }
}
