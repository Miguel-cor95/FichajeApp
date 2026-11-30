package es.fichajeapp.infraestructura.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/** Inicio de sesión y página de entrada (plan 8.2). */
@Controller
public class InicioControlador {

    @GetMapping("/login")
    public String login() {
        return "login";
    }

    @GetMapping("/")
    public String inicio() {
        return "redirect:/fichajes";
    }
}
