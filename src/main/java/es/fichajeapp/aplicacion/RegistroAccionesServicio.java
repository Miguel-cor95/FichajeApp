package es.fichajeapp.aplicacion;

import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import es.fichajeapp.infraestructura.persistencia.AccionAdminEntidad;
import es.fichajeapp.infraestructura.persistencia.AccionAdminRepositorio;
import es.fichajeapp.infraestructura.persistencia.AdministradorEntidad;
import es.fichajeapp.infraestructura.persistencia.AdministradorRepositorio;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpleadoRepositorio;

/**
 * Registro de las acciones del administrador (RF-22, HU-04.9): quién hizo qué y cuándo.
 * Se anota en la misma transacción que la acción, así que no hay acción sin registro. Las
 * correcciones no pasan por aquí: ya guardan su autor y su fecha (RN-09).
 */
@Service
public class RegistroAccionesServicio {

    /** Cuántas acciones enseña la pantalla, de la más reciente a la más antigua. */
    static final int MAXIMO = 200;

    public enum Accion {
        ALTA("Alta de empleado"),
        EDICION("Edición de empleado"),
        BAJA("Baja de empleado"),
        CODIGO("Código de vinculación generado"),
        DESVINCULACION("Cuenta de Telegram desvinculada"),
        EXPORTACION("Exportación a CSV");

        private final String texto;

        Accion(String texto) {
            this.texto = texto;
        }

        public String texto() {
            return texto;
        }
    }

    static final String EMPLEADO = "EMPLEADO";

    /** Una fila de la pantalla: la acción, su autor y, si es sobre un empleado, su nombre. */
    public record Linea(AccionAdminEntidad accion, String autor, String descripcion, String detalle, Long empleadoId) {
    }

    private final AccionAdminRepositorio acciones;
    private final AdministradorRepositorio administradores;
    private final EmpleadoRepositorio empleados;
    private final Clock reloj;

    public RegistroAccionesServicio(AccionAdminRepositorio acciones, AdministradorRepositorio administradores,
            EmpleadoRepositorio empleados, Clock reloj) {
        this.acciones = acciones;
        this.administradores = administradores;
        this.empleados = empleados;
        this.reloj = reloj;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void sobreEmpleado(long administradorId, Accion accion, long empleadoId) {
        acciones.save(new AccionAdminEntidad(administradorId, accion.name(), EMPLEADO, empleadoId, reloj.instant()));
    }

    /** @param detalle qué se exportó, por ejemplo «2026-11-23/2026-11-29» (como mucho 50 caracteres) */
    @Transactional
    public void exportacion(long administradorId, String detalle) {
        acciones.save(new AccionAdminEntidad(administradorId, Accion.EXPORTACION.name(), detalle, null,
                reloj.instant()));
    }

    /** Las últimas acciones de los administradores de la empresa (RN-11). */
    @Transactional(readOnly = true)
    public List<Linea> ultimas(long empresaId) {
        List<AccionAdminEntidad> lista = acciones.deEmpresa(empresaId, PageRequest.of(0, MAXIMO));
        Map<Long, String> autores = administradores.findAllById(
                        lista.stream().map(AccionAdminEntidad::getAdministradorId).distinct().toList()).stream()
                .collect(Collectors.toMap(AdministradorEntidad::getId, AdministradorEntidad::getNombre));
        Map<Long, String> nombres = empleados.findAllById(
                        lista.stream().map(AccionAdminEntidad::getElementoId).filter(id -> id != null).distinct().toList())
                .stream()
                .filter(e -> e.getEmpresaId() == empresaId)
                .collect(Collectors.toMap(EmpleadoEntidad::getId, e -> e.getNombre() + " " + e.getApellidos()));
        return lista.stream().map(a -> {
            Accion accion = Accion.valueOf(a.getAccion());
            boolean deEmpleado = EMPLEADO.equals(a.getElemento()) && a.getElementoId() != null;
            String detalle = deEmpleado ? nombres.getOrDefault(a.getElementoId(), "—") : formatoExportacion(a.getElemento());
            return new Linea(a, autores.getOrDefault(a.getAdministradorId(), "—"), accion.texto(), detalle,
                    deEmpleado ? a.getElementoId() : null);
        }).toList();
    }

    /** «2026-11-23/2026-11-29» → «del 23/11/2026 al 29/11/2026», y el empleado si lo había. */
    private static String formatoExportacion(String elemento) {
        String[] partes = elemento.split("/");
        if (partes.length < 2) {
            return elemento;
        }
        return "del " + fecha(partes[0]) + " al " + fecha(partes[1]) + (partes.length > 2 ? ", un empleado" : ", todos");
    }

    private static String fecha(String iso) {
        String[] p = iso.split("-");
        return p.length == 3 ? p[2] + "/" + p[1] + "/" + p[0] : iso;
    }
}
