package es.fichajeapp.infraestructura.persistencia;

import java.io.Serializable;
import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import org.hibernate.annotations.Immutable;

/**
 * Mensaje ya atendido. Su clave primaria (canal + id del mensaje) impide atender dos
 * veces el mismo mensaje (RN-03, D-16).
 */
@Entity
@Immutable
@Table(name = "mensaje_procesado")
public class MensajeProcesadoEntidad {

    @EmbeddedId
    private Clave clave;

    @Column(name = "procesado_en", nullable = false)
    private Instant procesadoEn;

    protected MensajeProcesadoEntidad() {
    }

    public MensajeProcesadoEntidad(String canal, String idMensaje, Instant procesadoEn) {
        this.clave = new Clave(canal, idMensaje);
        this.procesadoEn = procesadoEn;
    }

    public Clave getClave() {
        return clave;
    }

    public Instant getProcesadoEn() {
        return procesadoEn;
    }

    /** Clave compuesta: canal e id del mensaje en ese canal (en Telegram, el update_id). */
    @Embeddable
    public record Clave(
            @Column(name = "canal", length = 20) String canal,
            @Column(name = "id_mensaje", length = 64) String idMensaje) implements Serializable {
    }
}
