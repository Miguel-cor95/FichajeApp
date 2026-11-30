package es.fichajeapp.aplicacion;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import es.fichajeapp.infraestructura.persistencia.CodigoVinculacionEntidad;
import es.fichajeapp.infraestructura.persistencia.CodigoVinculacionRepositorio;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpleadoRepositorio;
import es.fichajeapp.infraestructura.persistencia.VinculacionRepositorio;

/**
 * Alta, edición y baja de empleados (RF-10). Nada se borra (RN-15). Todo recibe la empresa
 * del administrador: un empleado de otra empresa se trata como si no existiera (RN-11).
 */
@Service
public class EmpleadosServicio {

    static final String ID_REPETIDO = "Ya hay otro empleado con ese identificador interno.";

    private final EmpleadoRepositorio empleados;
    private final VinculacionRepositorio vinculaciones;
    private final CodigoVinculacionRepositorio codigos;
    private final RegistroAccionesServicio registro;
    private final Clock reloj;

    public EmpleadosServicio(EmpleadoRepositorio empleados, VinculacionRepositorio vinculaciones,
            CodigoVinculacionRepositorio codigos, RegistroAccionesServicio registro, Clock reloj) {
        this.empleados = empleados;
        this.vinculaciones = vinculaciones;
        this.codigos = codigos;
        this.registro = registro;
        this.reloj = reloj;
    }

    @Transactional(readOnly = true)
    public List<FichaEmpleado> listar(long empresaId) {
        return empleados.findByEmpresaIdOrderByApellidosAscNombreAsc(empresaId).stream()
                .map(this::ficha)
                .toList();
    }

    @Transactional(readOnly = true)
    public Optional<FichaEmpleado> ficha(long empresaId, long empleadoId) {
        return empleados.findByIdAndEmpresaId(empleadoId, empresaId).map(this::ficha);
    }

    /** HU-04.2: el empleado nuevo queda activo y sin vincular. */
    @Transactional
    public long alta(long empresaId, long administradorId, DatosEmpleado datos) {
        comprobarIdentificador(empresaId, null, datos.identificadorInterno());
        long id = empleados.save(new EmpleadoEntidad(empresaId, datos.nombre(), datos.apellidos(),
                datos.identificadorInterno(), reloj.instant())).getId();
        registro.sobreEmpleado(administradorId, RegistroAccionesServicio.Accion.ALTA, id);
        return id;
    }

    @Transactional
    public boolean editar(long empresaId, long administradorId, long empleadoId, DatosEmpleado datos) {
        Optional<EmpleadoEntidad> empleado = empleados.findByIdAndEmpresaId(empleadoId, empresaId);
        if (empleado.isEmpty()) {
            return false;
        }
        comprobarIdentificador(empresaId, empleadoId, datos.identificadorInterno());
        empleado.get().editar(datos.nombre(), datos.apellidos(), datos.identificadorInterno());
        registro.sobreEmpleado(administradorId, RegistroAccionesServicio.Accion.EDICION, empleadoId);
        return true;
    }

    /**
     * HU-04.5: deja de poder fichar y se conservan sus datos. Su código pendiente, si lo hay,
     * deja de valer. La cuenta sigue vinculada para que pueda consultar sus horas (P-16).
     */
    @Transactional
    public boolean darDeBaja(long empresaId, long administradorId, long empleadoId) {
        Optional<EmpleadoEntidad> empleado = empleados.findByIdAndEmpresaId(empleadoId, empresaId);
        if (empleado.isEmpty()) {
            return false;
        }
        if (!empleado.get().isActivo()) {
            throw new OperacionNoPermitida("Este empleado ya estaba de baja.");
        }
        Instant ahora = reloj.instant();
        empleado.get().darDeBaja(ahora);
        codigos.findByEmpleadoIdAndUsadoEnIsNullAndAnuladoEnIsNull(empleadoId).forEach(c -> c.anular(ahora));
        registro.sobreEmpleado(administradorId, RegistroAccionesServicio.Accion.BAJA, empleadoId);
        return true;
    }

    private FichaEmpleado ficha(EmpleadoEntidad empleado) {
        Instant ahora = reloj.instant();
        Instant caducidad = codigos.findByEmpleadoIdAndUsadoEnIsNullAndAnuladoEnIsNull(empleado.getId()).stream()
                .map(CodigoVinculacionEntidad::getCaducaEn)
                .filter(ahora::isBefore)
                .max(Instant::compareTo)
                .orElse(null);
        return new FichaEmpleado(empleado,
                vinculaciones.findByEmpleadoIdAndDesvinculadaEnIsNull(empleado.getId()).orElse(null), caducidad);
    }

    private void comprobarIdentificador(long empresaId, Long empleadoId, String identificador) {
        if (identificador == null) {
            return;
        }
        boolean repetido = empleados.findByEmpresaIdOrderByApellidosAscNombreAsc(empresaId).stream()
                .anyMatch(e -> identificador.equalsIgnoreCase(e.getIdentificadorInterno()) && !e.getId().equals(empleadoId));
        if (repetido) {
            throw new OperacionNoPermitida(ID_REPETIDO);
        }
    }
}
