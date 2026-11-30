package es.fichajeapp.infraestructura.web;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Optional;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import es.fichajeapp.aplicacion.ConsultaHorasServicio;
import es.fichajeapp.aplicacion.EmpleadosServicio;
import es.fichajeapp.aplicacion.ExportacionServicio;
import es.fichajeapp.aplicacion.RegistroAccionesServicio;
import es.fichajeapp.infraestructura.seguridad.AdministradorDetalles;

/** Formulario de exportación y descarga del CSV (RF-14, plan 8.2). */
@Controller
public class ExportacionControlador {

    private final ExportacionServicio exportacion;
    private final EmpleadosServicio empleados;
    private final ConsultaHorasServicio consultas;
    private final RegistroAccionesServicio registro;

    public ExportacionControlador(ExportacionServicio exportacion, EmpleadosServicio empleados,
            ConsultaHorasServicio consultas, RegistroAccionesServicio registro) {
        this.exportacion = exportacion;
        this.empleados = empleados;
        this.consultas = consultas;
        this.registro = registro;
    }

    @GetMapping("/exportar")
    public String formulario(@AuthenticationPrincipal AdministradorDetalles admin, Model model) {
        LocalDate lunes = consultas.lunesDeEstaSemana(admin.zona());
        model.addAttribute("empleados", empleados.listar(admin.empresaId()));
        model.addAttribute("desde", lunes);
        model.addAttribute("hasta", lunes.plusDays(6));
        return "exportar";
    }

    @GetMapping("/exportar/csv")
    public Object csv(@AuthenticationPrincipal AdministradorDetalles admin, @RequestParam Optional<Long> empleado,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            Model model) {
        if (desde.isAfter(hasta)) {
            model.addAttribute("empleados", empleados.listar(admin.empresaId()));
            model.addAttribute("desde", desde);
            model.addAttribute("hasta", hasta);
            model.addAttribute("error", "La fecha «Desde» no puede ser posterior a «Hasta».");
            return "exportar";
        }
        byte[] csv = exportacion.csv(admin.empresaId(), empleado, desde, hasta).orElseThrow(NoEncontrado::new);
        // Se anota después de generarlo: un CSV de otra empresa da 404 y no deja registro (RF-22).
        registro.exportacion(admin.id(), desde + "/" + hasta + empleado.map(id -> "/" + id).orElse(""));
        String nombre = "fichajes_" + desde + "_" + hasta + ".csv";
        return ResponseEntity.ok()
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(nombre).build().toString())
                .body(csv);
    }
}
