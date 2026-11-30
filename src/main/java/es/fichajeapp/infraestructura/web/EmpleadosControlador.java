package es.fichajeapp.infraestructura.web;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import jakarta.validation.Valid;

import es.fichajeapp.aplicacion.EmpleadosServicio;
import es.fichajeapp.aplicacion.FichaEmpleado;
import es.fichajeapp.aplicacion.OperacionNoPermitida;
import es.fichajeapp.aplicacion.VinculacionServicio;
import es.fichajeapp.aplicacion.VinculacionServicio.CodigoGenerado;
import es.fichajeapp.infraestructura.seguridad.AdministradorDetalles;

/**
 * Pantallas de empleados (plan 8.2): lista, alta, ficha, edición, código de vinculación,
 * desvincular y dar de baja. Cada acción es un POST que termina en una redirección con un
 * mensaje (D-19); las que no se pueden deshacer piden confirmación en su propia página (D-18).
 */
@Controller
@RequestMapping("/empleados")
public class EmpleadosControlador {

    private final EmpleadosServicio empleados;
    private final VinculacionServicio vinculacion;
    private final String usuarioBot;

    public EmpleadosControlador(EmpleadosServicio empleados, VinculacionServicio vinculacion,
            @Value("${fichajeapp.telegram.usuario-bot:}") String usuarioBot) {
        this.empleados = empleados;
        this.vinculacion = vinculacion;
        this.usuarioBot = usuarioBot.startsWith("@") ? usuarioBot.substring(1) : usuarioBot;
    }

    @GetMapping
    public String lista(@AuthenticationPrincipal AdministradorDetalles admin, Model model) {
        model.addAttribute("empleados", empleados.listar(admin.empresaId()));
        return "empleados/lista";
    }

    @GetMapping("/nuevo")
    public String nuevo(Model model) {
        model.addAttribute("formulario", new EmpleadoFormulario());
        return "empleados/formulario";
    }

    @PostMapping
    public String alta(@AuthenticationPrincipal AdministradorDetalles admin,
            @Valid @ModelAttribute("formulario") EmpleadoFormulario formulario, BindingResult errores,
            RedirectAttributes redireccion) {
        if (errores.hasErrors()) {
            return "empleados/formulario";
        }
        try {
            long id = empleados.alta(admin.empresaId(), admin.id(), formulario.datos());
            redireccion.addFlashAttribute("mensaje", "Empleado dado de alta.");
            return "redirect:/empleados/" + id;
        } catch (OperacionNoPermitida e) {
            errores.rejectValue("identificadorInterno", "repetido", e.getMessage());
            return "empleados/formulario";
        }
    }

    @GetMapping("/{id}")
    public String ficha(@AuthenticationPrincipal AdministradorDetalles admin, @PathVariable long id, Model model) {
        model.addAttribute("ficha", buscar(admin, id));
        return "empleados/ficha";
    }

    @GetMapping("/{id}/editar")
    public String editar(@AuthenticationPrincipal AdministradorDetalles admin, @PathVariable long id, Model model) {
        FichaEmpleado ficha = buscar(admin, id);
        model.addAttribute("ficha", ficha);
        model.addAttribute("formulario", EmpleadoFormulario.de(ficha.empleado()));
        return "empleados/formulario";
    }

    @PostMapping("/{id}")
    public String guardar(@AuthenticationPrincipal AdministradorDetalles admin, @PathVariable long id,
            @Valid @ModelAttribute("formulario") EmpleadoFormulario formulario, BindingResult errores,
            Model model, RedirectAttributes redireccion) {
        FichaEmpleado ficha = buscar(admin, id);
        if (errores.hasErrors()) {
            model.addAttribute("ficha", ficha);
            return "empleados/formulario";
        }
        try {
            empleados.editar(admin.empresaId(), admin.id(), id, formulario.datos());
        } catch (OperacionNoPermitida e) {
            errores.rejectValue("identificadorInterno", "repetido", e.getMessage());
            model.addAttribute("ficha", ficha);
            return "empleados/formulario";
        }
        redireccion.addFlashAttribute("mensaje", "Datos guardados.");
        return "redirect:/empleados/" + id;
    }

    /** Genera el código y lo enseña en la página siguiente, una sola vez (D-20). */
    @PostMapping("/{id}/codigo")
    public String generarCodigo(@AuthenticationPrincipal AdministradorDetalles admin, @PathVariable long id,
            RedirectAttributes redireccion) {
        try {
            CodigoGenerado codigo = vinculacion.generarCodigo(admin.empresaId(), id, admin.id())
                    .orElseThrow(NoEncontrado::new);
            redireccion.addFlashAttribute("codigo", codigo);
            return "redirect:/empleados/" + id + "/codigo";
        } catch (OperacionNoPermitida e) {
            redireccion.addFlashAttribute("error", e.getMessage());
            return "redirect:/empleados/" + id;
        }
    }

    @GetMapping("/{id}/codigo")
    public String codigo(@AuthenticationPrincipal AdministradorDetalles admin, @PathVariable long id, Model model) {
        FichaEmpleado ficha = buscar(admin, id);
        if (!model.containsAttribute("codigo")) {
            // Al recargar ya no se ve: el código no se guarda en claro (D-09).
            return "redirect:/empleados/" + id;
        }
        model.addAttribute("ficha", ficha);
        CodigoGenerado codigo = (CodigoGenerado) model.getAttribute("codigo");
        if (!usuarioBot.isBlank()) {
            model.addAttribute("enlace", "https://t.me/" + usuarioBot + "?start=" + codigo.codigo());
        }
        return "empleados/codigo";
    }

    @GetMapping("/{id}/desvincular")
    public String confirmarDesvincular(@AuthenticationPrincipal AdministradorDetalles admin, @PathVariable long id,
            Model model) {
        model.addAttribute("ficha", buscar(admin, id));
        model.addAttribute("accion", "desvincular");
        return "empleados/confirmar";
    }

    @PostMapping("/{id}/desvincular")
    public String desvincular(@AuthenticationPrincipal AdministradorDetalles admin, @PathVariable long id,
            RedirectAttributes redireccion) {
        try {
            if (!vinculacion.desvincular(admin.empresaId(), id, admin.id())) {
                throw new NoEncontrado();
            }
            redireccion.addFlashAttribute("mensaje", "Cuenta de Telegram desvinculada. Ya no puede fichar.");
        } catch (OperacionNoPermitida e) {
            redireccion.addFlashAttribute("error", e.getMessage());
        }
        return "redirect:/empleados/" + id;
    }

    @GetMapping("/{id}/baja")
    public String confirmarBaja(@AuthenticationPrincipal AdministradorDetalles admin, @PathVariable long id,
            Model model) {
        model.addAttribute("ficha", buscar(admin, id));
        model.addAttribute("accion", "baja");
        return "empleados/confirmar";
    }

    @PostMapping("/{id}/baja")
    public String baja(@AuthenticationPrincipal AdministradorDetalles admin, @PathVariable long id,
            RedirectAttributes redireccion) {
        try {
            if (!empleados.darDeBaja(admin.empresaId(), admin.id(), id)) {
                throw new NoEncontrado();
            }
            redireccion.addFlashAttribute("mensaje", "Empleado dado de baja. Ya no puede fichar y sus datos se conservan.");
        } catch (OperacionNoPermitida e) {
            redireccion.addFlashAttribute("error", e.getMessage());
        }
        return "redirect:/empleados/" + id;
    }

    private FichaEmpleado buscar(AdministradorDetalles admin, long id) {
        return empleados.ficha(admin.empresaId(), id).orElseThrow(NoEncontrado::new);
    }
}
