package es.fichajeapp.infraestructura.web;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import es.fichajeapp.aplicacion.CorreccionServicio;
import es.fichajeapp.aplicacion.EmpleadosServicio;
import es.fichajeapp.aplicacion.OperacionNoPermitida;
import es.fichajeapp.dominio.fichaje.TipoFichaje;
import es.fichajeapp.infraestructura.seguridad.AdministradorDetalles;

/**
 * Historial y corrección de un tramo, y añadir un fichaje omitido (RF-16, RF-17, plan
 * 8.2). Cada corrección lleva motivo obligatorio; si se rechaza (RN-06, RN-10), se vuelve
 * a la página con el motivo del rechazo.
 */
@Controller
public class CorreccionesControlador {

    private final CorreccionServicio correcciones;
    private final EmpleadosServicio empleados;

    public CorreccionesControlador(CorreccionServicio correcciones, EmpleadosServicio empleados) {
        this.correcciones = correcciones;
        this.empleados = empleados;
    }

    @GetMapping("/tramos/{fichajeId}")
    public String tramo(@AuthenticationPrincipal AdministradorDetalles admin, @PathVariable long fichajeId, Model model) {
        model.addAttribute("historial", correcciones.historial(admin.empresaId(), fichajeId).orElseThrow(NoEncontrado::new));
        model.addAttribute("fichajeId", fichajeId);
        return "tramo";
    }

    /**
     * @param accion   {@code ANADIR_SALIDA}, {@code CAMBIAR_HORA} o {@code ANULAR}
     * @param objetivo el fichaje que se cambia o se anula
     */
    @PostMapping("/tramos/{fichajeId}/correcciones")
    public String corregir(@AuthenticationPrincipal AdministradorDetalles admin, @PathVariable long fichajeId,
            @RequestParam String accion, @RequestParam Optional<Long> objetivo,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) Optional<LocalDate> fecha,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) Optional<LocalTime> hora,
            @RequestParam(defaultValue = "") String motivo, RedirectAttributes redireccion) {
        var historial = correcciones.historial(admin.empresaId(), fichajeId).orElseThrow(NoEncontrado::new);
        try {
            Optional<CorreccionServicio.Resultado> resultado = switch (accion) {
                case "ANADIR_SALIDA" -> correcciones.anadir(admin.empresaId(), admin.id(), historial.empleado().getId(),
                        TipoFichaje.SALIDA, requerida(fecha), requerida(hora), motivo);
                case "CAMBIAR_HORA" -> correcciones.cambiarHora(admin.empresaId(), admin.id(),
                        objetivo.orElseThrow(NoEncontrado::new), requerida(fecha), requerida(hora), motivo);
                case "ANULAR" -> correcciones.anular(admin.empresaId(), admin.id(),
                        objetivo.orElseThrow(NoEncontrado::new), motivo);
                default -> throw new NoEncontrado();
            };
            CorreccionServicio.Resultado hecho = resultado.orElseThrow(NoEncontrado::new);
            redireccion.addFlashAttribute("mensaje", "Corrección guardada." + hecho.aviso().map(a -> " " + a).orElse(""));
        } catch (OperacionNoPermitida e) {
            redireccion.addFlashAttribute("error", "No se ha guardado: " + e.getMessage());
        }
        return "redirect:/tramos/" + fichajeId;
    }

    @GetMapping("/fichajes/nuevo")
    public String nuevo(@AuthenticationPrincipal AdministradorDetalles admin, @RequestParam Optional<Long> empleado,
            Model model) {
        model.addAttribute("empleados", empleados.listar(admin.empresaId()));
        model.addAttribute("empleadoElegido", empleado.orElse(null));
        return "fichaje-nuevo";
    }

    @PostMapping("/fichajes")
    public String anadir(@AuthenticationPrincipal AdministradorDetalles admin, @RequestParam long empleado,
            @RequestParam TipoFichaje tipo,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) Optional<LocalDate> fecha,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) Optional<LocalTime> hora,
            @RequestParam(defaultValue = "") String motivo, RedirectAttributes redireccion) {
        try {
            CorreccionServicio.Resultado hecho = correcciones.anadir(admin.empresaId(), admin.id(), empleado, tipo,
                    requerida(fecha), requerida(hora), motivo).orElseThrow(NoEncontrado::new);
            redireccion.addFlashAttribute("mensaje", "Fichaje añadido." + hecho.aviso().map(a -> " " + a).orElse(""));
            return "redirect:/tramos/" + hecho.fichajeId();
        } catch (OperacionNoPermitida e) {
            redireccion.addFlashAttribute("error", "No se ha guardado: " + e.getMessage());
            return "redirect:/fichajes/nuevo?empleado=" + empleado;
        }
    }

    private static <T> T requerida(Optional<T> valor) {
        return valor.orElseThrow(() -> new OperacionNoPermitida("Indica la fecha y la hora."));
    }
}
