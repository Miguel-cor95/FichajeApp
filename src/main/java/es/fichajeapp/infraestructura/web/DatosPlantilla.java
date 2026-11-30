package es.fichajeapp.infraestructura.web;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ModelAttribute;

import es.fichajeapp.infraestructura.seguridad.AdministradorDetalles;

/** Pone el administrador de la sesión en todas las páginas, para la cabecera (plan 8.3). */
@ControllerAdvice
public class DatosPlantilla {

    @ModelAttribute("admin")
    public AdministradorDetalles admin(@AuthenticationPrincipal AdministradorDetalles admin) {
        return admin;
    }
}
