package es.fichajeapp.infraestructura.persistencia;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Código de vinculación de un solo uso. Solo se guarda su hash SHA-256 (D-09, RN-12). */
@Entity
@Table(name = "codigo_vinculacion")
public class CodigoVinculacionEntidad {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "empleado_id", nullable = false, updatable = false)
    private Long empleadoId;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "hash_codigo", nullable = false, length = 64, updatable = false)
    private String hashCodigo;

    @Column(name = "generado_por", nullable = false, updatable = false)
    private Long generadoPor;

    @Column(name = "generado_en", nullable = false, updatable = false)
    private Instant generadoEn;

    @Column(name = "caduca_en", nullable = false, updatable = false)
    private Instant caducaEn;

    @Column(name = "usado_en")
    private Instant usadoEn;

    @Column(name = "anulado_en")
    private Instant anuladoEn;

    protected CodigoVinculacionEntidad() {
    }

    public CodigoVinculacionEntidad(Long empleadoId, String hashCodigo, Long generadoPor,
            Instant generadoEn, Instant caducaEn) {
        this.empleadoId = empleadoId;
        this.hashCodigo = hashCodigo;
        this.generadoPor = generadoPor;
        this.generadoEn = generadoEn;
        this.caducaEn = caducaEn;
    }

    public void marcarUsado(Instant instante) {
        this.usadoEn = instante;
    }

    /** Generar un código nuevo anula el anterior (RN-12). */
    public void anular(Instant instante) {
        this.anuladoEn = instante;
    }

    public Long getId() {
        return id;
    }

    public Long getEmpleadoId() {
        return empleadoId;
    }

    public String getHashCodigo() {
        return hashCodigo;
    }

    public Long getGeneradoPor() {
        return generadoPor;
    }

    public Instant getGeneradoEn() {
        return generadoEn;
    }

    public Instant getCaducaEn() {
        return caducaEn;
    }

    public Instant getUsadoEn() {
        return usadoEn;
    }

    public Instant getAnuladoEn() {
        return anuladoEn;
    }
}
