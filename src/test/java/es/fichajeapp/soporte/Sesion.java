package es.fichajeapp.soporte;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;

import java.time.ZoneId;

import org.springframework.test.web.servlet.request.RequestPostProcessor;

import es.fichajeapp.infraestructura.seguridad.AdministradorDetalles;

/** Una sesión iniciada como administrador de una empresa, para las pruebas del panel. */
public final class Sesion {

    private Sesion() {
    }

    public static RequestPostProcessor como(long adminId, long empresaId, String empresa) {
        return user(new AdministradorDetalles(adminId, empresaId, empresa, ZoneId.of("Europe/Madrid"), "Marta",
                "marta", "{noop}x", true, false));
    }
}
