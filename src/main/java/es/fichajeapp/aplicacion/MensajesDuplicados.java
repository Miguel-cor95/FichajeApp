package es.fichajeapp.aplicacion;

import java.time.Clock;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.EntityManager;

import es.fichajeapp.infraestructura.persistencia.MensajeProcesadoEntidad;
import es.fichajeapp.infraestructura.persistencia.MensajeProcesadoRepositorio;

/**
 * Cada mensaje se atiende como mucho una vez (RN-03). Todo mensaje atendido se anota en
 * la misma transacción que lo que guarde (D-16).
 */
@Component
public class MensajesDuplicados {

    private final MensajeProcesadoRepositorio mensajes;
    private final EntityManager entityManager;
    private final Clock reloj;

    public MensajesDuplicados(MensajeProcesadoRepositorio mensajes, EntityManager entityManager, Clock reloj) {
        this.mensajes = mensajes;
        this.entityManager = entityManager;
        this.reloj = reloj;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public boolean yaProcesado(String canal, String idMensaje) {
        return mensajes.existsById(new MensajeProcesadoEntidad.Clave(canal, idMensaje));
    }

    /**
     * Anota el mensaje. Se usa {@code persist} y no {@code save}: con una clave que ya
     * existe, {@code save} haría un merge y no fallaría. Así, si dos copias del mismo
     * mensaje se cruzan, la clave primaria hace fallar la segunda transacción entera.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void anotar(String canal, String idMensaje) {
        entityManager.persist(new MensajeProcesadoEntidad(canal, idMensaje, reloj.instant()));
        entityManager.flush();
    }
}
