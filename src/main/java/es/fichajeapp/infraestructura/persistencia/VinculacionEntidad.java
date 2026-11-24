package es.fichajeapp.infraestructura.persistencia;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Asociación entre un empleado y una cuenta de un canal de mensajería (D-08). Se
 * desvincula, nunca se borra. Las columnas generadas de la tabla, que impiden dos
 * vinculaciones activas (RN-13), no se mapean: las mantiene MySQL.
 */
@Entity
@Table(name = "vinculacion")
public class VinculacionEntidad {

    public static final String CANAL_TELEGRAM = "TELEGRAM";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "empleado_id", nullable = false, updatable = false)
    private Long empleadoId;

    @Column(nullable = false, length = 20, updatable = false)
    private String canal;

    /** Identificador numérico de la cuenta, nunca su alias (RN-13). */
    @Column(name = "id_externo", nullable = false, length = 64, updatable = false)
    private String idExterno;

    @Column(name = "chat_externo", nullable = false, length = 64, updatable = false)
    private String chatExterno;

    @Column(name = "nombre_visible", nullable = false, length = 150, updatable = false)
    private String nombreVisible;

    @Column(name = "vinculada_en", nullable = false, updatable = false)
    private Instant vinculadaEn;

    @Column(name = "desvinculada_en")
    private Instant desvinculadaEn;

    @Column(name = "desvinculada_por")
    private Long desvinculadaPor;

    protected VinculacionEntidad() {
    }

    public VinculacionEntidad(Long empleadoId, String canal, String idExterno,
            String chatExterno, String nombreVisible, Instant vinculadaEn) {
        this.empleadoId = empleadoId;
        this.canal = canal;
        this.idExterno = idExterno;
        this.chatExterno = chatExterno;
        this.nombreVisible = nombreVisible;
        this.vinculadaEn = vinculadaEn;
    }

    /** Desvinculación hecha por un administrador (RF-11). */
    public void desvincular(Long administradorId, Instant instante) {
        this.desvinculadaPor = administradorId;
        this.desvinculadaEn = instante;
    }

    public boolean isActiva() {
        return desvinculadaEn == null;
    }

    public Long getId() {
        return id;
    }

    public Long getEmpleadoId() {
        return empleadoId;
    }

    public String getCanal() {
        return canal;
    }

    public String getIdExterno() {
        return idExterno;
    }

    public String getChatExterno() {
        return chatExterno;
    }

    public String getNombreVisible() {
        return nombreVisible;
    }

    public Instant getVinculadaEn() {
        return vinculadaEn;
    }

    public Instant getDesvinculadaEn() {
        return desvinculadaEn;
    }

    public Long getDesvinculadaPor() {
        return desvinculadaPor;
    }
}
