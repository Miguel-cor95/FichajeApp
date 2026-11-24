package es.fichajeapp.infraestructura.persistencia;

import java.time.ZoneId;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Empresa cliente. Se cargan como datos iniciales: la aplicación solo las lee (RF-15). */
@Entity
@Table(name = "empresa")
public class EmpresaEntidad {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String nombre;

    /** Zona horaria con la que se muestran las horas (P-05). */
    @Column(name = "zona_horaria", nullable = false, length = 50)
    private String zonaHoraria;

    protected EmpresaEntidad() {
    }

    public Long getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public ZoneId getZonaHoraria() {
        return ZoneId.of(zonaHoraria);
    }
}
