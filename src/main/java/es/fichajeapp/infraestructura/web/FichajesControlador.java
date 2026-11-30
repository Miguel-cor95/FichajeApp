package es.fichajeapp.infraestructura.web;

import java.time.LocalDate;
import java.util.Optional;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import es.fichajeapp.aplicacion.ConsultaHorasServicio;
import es.fichajeapp.aplicacion.EmpleadosServicio;
import es.fichajeapp.infraestructura.seguridad.AdministradorDetalles;

/**
 * Listado de fichajes con filtros (RF-12, RF-13, HU-05). Es la pantalla de inicio y abre
 * en la semana actual de todos los empleados.
 */
@Controller
public class FichajesControlador {

    private final ConsultaHorasServicio consultas;
    private final EmpleadosServicio empleados;

    public FichajesControlador(ConsultaHorasServicio consultas, EmpleadosServicio empleados) {
        this.consultas = consultas;
        this.empleados = empleados;
    }

    @GetMapping("/fichajes")
    public String listado(@AuthenticationPrincipal AdministradorDetalles admin,
            @RequestParam Optional<Long> empleado,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) Optional<LocalDate> desde,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) Optional<LocalDate> hasta,
            Model model) {
        LocalDate lunes = consultas.lunesDeEstaSemana(admin.zona());
        LocalDate inicio = desde.orElse(hasta.map(h -> h.minusDays(6)).orElse(lunes));
        LocalDate fin = hasta.orElse(inicio.plusDays(6));
        model.addAttribute("empleados", empleados.listar(admin.empresaId()));
        model.addAttribute("empleadoElegido", empleado.orElse(null));
        model.addAttribute("desde", inicio);
        model.addAttribute("hasta", fin);
        if (inicio.isAfter(fin)) {
            model.addAttribute("error", "La fecha «Desde» no puede ser posterior a «Hasta».");
            return "fichajes";
        }
        model.addAttribute("listado", consultas.listado(admin.empresaId(), empleado, inicio, fin)
                .orElseThrow(NoEncontrado::new));
        return "fichajes";
    }
}
