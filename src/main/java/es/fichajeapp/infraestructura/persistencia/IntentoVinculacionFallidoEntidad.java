package es.fichajeapp.infraestructura.persistencia;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import org.hibernate.annotations.Immutable;

/** Intento fallido de vinculación: se cuentan los de los últimos 15 minutos (RN-12). */
@Entity
@Immutable
@Table(name = "intento_vinculacion_fallido")
public class IntentoVinculacionFallidoEntidad {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 20)
    private String canal;

    @Column(name = "id_externo", nullable = false, length = 64)
    private String idExterno;

    @Column(nullable = false)
    private Instant instante;

    protected IntentoVinculacionFallidoEntidad() {
    }

    public IntentoVinculacionFallidoEntidad(String canal, String idExterno, Instant instante) {
        this.canal = canal;
        this.idExterno = idExterno;
        this.instante = instante;
    }

    public Long getId() {
        return id;
    }

    public String getCanal() {
        return canal;
    }

    public String getIdExterno() {
        return idExterno;
    }

    public Instant getInstante() {
        return instante;
    }
}
