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

import es.fichajeapp.dominio.fichaje.OrigenFichaje;
import es.fichajeapp.dominio.fichaje.TipoFichaje;

/**
 * Fichaje de entrada o de salida. Es inmutable (RN-09, D-06): no tiene métodos para
 * cambiarlo, Hibernate no genera nunca un UPDATE y, además, el usuario de MySQL de la
 * aplicación solo puede insertar en esta tabla (D-07).
 */
@Entity
@Immutable
@Table(name = "fichaje")
public class FichajeEntidad {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "empleado_id", nullable = false)
    private Long empleadoId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 10)
    private TipoFichaje tipo;

    /** Hora del mensaje de Telegram (RN-07), en UTC (const. IV). */
    @Column(nullable = false)
    private Instant instante;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 12)
    private OrigenFichaje origen;

    /** Cuándo lo guardó la aplicación (puede ser más tarde que {@link #instante}). */
    @Column(name = "registrado_en", nullable = false)
    private Instant registradoEn;

    protected FichajeEntidad() {
    }

    public FichajeEntidad(Long empleadoId, TipoFichaje tipo, Instant instante,
            OrigenFichaje origen, Instant registradoEn) {
        this.empleadoId = empleadoId;
        this.tipo = tipo;
        this.instante = instante;
        this.origen = origen;
        this.registradoEn = registradoEn;
    }

    public Long getId() {
        return id;
    }

    public Long getEmpleadoId() {
        return empleadoId;
    }

    public TipoFichaje getTipo() {
        return tipo;
    }

    public Instant getInstante() {
        return instante;
    }

    public OrigenFichaje getOrigen() {
        return origen;
    }

    public Instant getRegistradoEn() {
        return registradoEn;
    }
}
