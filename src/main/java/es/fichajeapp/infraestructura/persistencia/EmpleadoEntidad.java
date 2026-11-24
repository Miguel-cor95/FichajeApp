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

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Empleado de una empresa. No se borra nunca: se da de baja (RN-14, RN-15). */
@Entity
@Table(name = "empleado")
public class EmpleadoEntidad {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** No cambia nunca: un empleado no pasa de una empresa a otra (plan 3.2). */
    @Column(name = "empresa_id", nullable = false, updatable = false)
    private Long empresaId;

    @Column(nullable = false, length = 100)
    private String nombre;

    @Column(nullable = false, length = 150)
    private String apellidos;

    @Column(name = "identificador_interno", length = 50)
    private String identificadorInterno;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 10)
    private EstadoEmpleado estado;

    @Column(name = "dado_de_alta_en", nullable = false, updatable = false)
    private Instant dadoDeAltaEn;

    @Column(name = "dado_de_baja_en")
    private Instant dadoDeBajaEn;

    protected EmpleadoEntidad() {
    }

    public EmpleadoEntidad(Long empresaId, String nombre, String apellidos,
            String identificadorInterno, Instant dadoDeAltaEn) {
        this.empresaId = empresaId;
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.identificadorInterno = identificadorInterno;
        this.estado = EstadoEmpleado.ACTIVO;
        this.dadoDeAltaEn = dadoDeAltaEn;
    }

    /** Edición de los datos personales (RF-10). */
    public void editar(String nombre, String apellidos, String identificadorInterno) {
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.identificadorInterno = identificadorInterno;
    }

    /** Baja: deja de poder fichar y se conservan sus datos (RN-14). */
    public void darDeBaja(Instant instante) {
        this.estado = EstadoEmpleado.BAJA;
        this.dadoDeBajaEn = instante;
    }

    public boolean isActivo() {
        return estado == EstadoEmpleado.ACTIVO;
    }

    public Long getId() {
        return id;
    }

    public Long getEmpresaId() {
        return empresaId;
    }

    public String getNombre() {
        return nombre;
    }

    public String getApellidos() {
        return apellidos;
    }

    public String getIdentificadorInterno() {
        return identificadorInterno;
    }

    public EstadoEmpleado getEstado() {
        return estado;
    }

    public Instant getDadoDeAltaEn() {
        return dadoDeAltaEn;
    }

    public Instant getDadoDeBajaEn() {
        return dadoDeBajaEn;
    }
}
