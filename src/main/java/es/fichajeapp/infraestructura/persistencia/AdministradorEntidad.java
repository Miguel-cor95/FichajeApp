package es.fichajeapp.infraestructura.persistencia;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Administrador de una empresa. Se carga como dato inicial (RF-15); la aplicación solo
 * actualiza los intentos fallidos de inicio de sesión y el bloqueo (RN-16).
 */
@Entity
@Table(name = "administrador")
public class AdministradorEntidad {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "empresa_id", nullable = false, updatable = false)
    private Long empresaId;

    @Column(nullable = false, length = 50, updatable = false)
    private String usuario;

    /** Hash BCrypt de la contraseña, nunca la contraseña en claro (RNF-04). */
    @Column(name = "hash_contrasena", nullable = false, length = 100, updatable = false)
    private String hashContrasena;

    @Column(nullable = false, length = 100, updatable = false)
    private String nombre;

    @Column(name = "intentos_fallidos", nullable = false)
    private int intentosFallidos;

    @Column(name = "bloqueado_hasta")
    private Instant bloqueadoHasta;

    @Column(nullable = false, updatable = false)
    private boolean activo;

    protected AdministradorEntidad() {
    }

    public Long getId() {
        return id;
    }

    public Long getEmpresaId() {
        return empresaId;
    }

    public String getUsuario() {
        return usuario;
    }

    public String getHashContrasena() {
        return hashContrasena;
    }

    public String getNombre() {
        return nombre;
    }

    public int getIntentosFallidos() {
        return intentosFallidos;
    }

    public Instant getBloqueadoHasta() {
        return bloqueadoHasta;
    }

    public boolean isActivo() {
        return activo;
    }

    public void setIntentosFallidos(int intentosFallidos) {
        this.intentosFallidos = intentosFallidos;
    }

    public void setBloqueadoHasta(Instant bloqueadoHasta) {
        this.bloqueadoHasta = bloqueadoHasta;
    }
}
