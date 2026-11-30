package es.fichajeapp.infraestructura.web;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

import es.fichajeapp.aplicacion.RegistroAccionesServicio;
import es.fichajeapp.infraestructura.seguridad.AdministradorDetalles;

/** Registro de acciones de los administradores de la empresa (RF-22). */
@Controller
public class AccionesControlador {

    private final RegistroAccionesServicio registro;

    public AccionesControlador(RegistroAccionesServicio registro) {
        this.registro = registro;
    }

    @GetMapping("/acciones")
    public String acciones(@AuthenticationPrincipal AdministradorDetalles admin, Model model) {
        model.addAttribute("acciones", registro.ultimas(admin.empresaId()));
        return "acciones";
    }
}
