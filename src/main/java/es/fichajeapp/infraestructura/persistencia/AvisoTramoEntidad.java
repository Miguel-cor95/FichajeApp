package es.fichajeapp.infraestructura.persistencia;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import org.hibernate.annotations.Immutable;

/** Aviso de tramo pendiente de salida ya enviado: uno por tramo (RF-20, P2). */
@Entity
@Immutable
@Table(name = "aviso_tramo")
public class AvisoTramoEntidad {

    /** Id del fichaje de entrada del tramo. */
    @Id
    @Column(name = "fichaje_id")
    private Long fichajeId;

    @Column(name = "enviado_en", nullable = false)
    private Instant enviadoEn;

    protected AvisoTramoEntidad() {
    }

    public AvisoTramoEntidad(Long fichajeId, Instant enviadoEn) {
        this.fichajeId = fichajeId;
        this.enviadoEn = enviadoEn;
    }

    public Long getFichajeId() {
        return fichajeId;
    }

    public Instant getEnviadoEn() {
        return enviadoEn;
    }
}
