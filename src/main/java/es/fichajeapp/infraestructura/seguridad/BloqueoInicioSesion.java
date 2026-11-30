package es.fichajeapp.infraestructura.seguridad;

import java.time.Clock;
import java.time.Duration;

import org.springframework.context.event.EventListener;
import org.springframework.security.authentication.event.AuthenticationFailureBadCredentialsEvent;
import org.springframework.security.authentication.event.AuthenticationSuccessEvent;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import es.fichajeapp.infraestructura.persistencia.AdministradorRepositorio;

/**
 * RN-16: 5 intentos fallidos seguidos sobre una cuenta la bloquean 15 minutos. Mientras
 * está bloqueada, Spring Security la rechaza sin comprobar la contraseña. El mensaje de
 * error es el mismo en todos los casos (HU-04.1).
 */
@Component
public class BloqueoInicioSesion {

    static final int FALLOS_MAX = 5;
    static final Duration BLOQUEO = Duration.ofMinutes(15);

    private final AdministradorRepositorio administradores;
    private final Clock reloj;

    public BloqueoInicioSesion(AdministradorRepositorio administradores, Clock reloj) {
        this.administradores = administradores;
        this.reloj = reloj;
    }

    @EventListener
    @Transactional
    public void alFallar(AuthenticationFailureBadCredentialsEvent evento) {
        // Con un usuario que no existe no hay nada que contar.
        administradores.findByUsuario(evento.getAuthentication().getName()).ifPresent(admin -> {
            int fallos = admin.getIntentosFallidos() + 1;
            if (fallos >= FALLOS_MAX) {
                admin.setBloqueadoHasta(reloj.instant().plus(BLOQUEO));
                fallos = 0;   // al acabar el bloqueo, vuelve a tener 5 intentos
            }
            admin.setIntentosFallidos(fallos);
        });
    }

    @EventListener
    @Transactional
    public void alEntrar(AuthenticationSuccessEvent evento) {
        administradores.findByUsuario(evento.getAuthentication().getName()).ifPresent(admin -> {
            admin.setIntentosFallidos(0);
            admin.setBloqueadoHasta(null);
        });
    }
}
