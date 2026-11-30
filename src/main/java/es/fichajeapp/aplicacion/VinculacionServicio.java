package es.fichajeapp.aplicacion;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import es.fichajeapp.dominio.vinculacion.GeneradorCodigo;
import es.fichajeapp.dominio.vinculacion.ReglasCodigo;
import es.fichajeapp.infraestructura.persistencia.CodigoVinculacionEntidad;
import es.fichajeapp.infraestructura.persistencia.CodigoVinculacionRepositorio;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpleadoRepositorio;
import es.fichajeapp.infraestructura.persistencia.EmpresaRepositorio;
import es.fichajeapp.infraestructura.persistencia.IntentoVinculacionFallidoEntidad;
import es.fichajeapp.infraestructura.persistencia.IntentoVinculacionFallidoRepositorio;
import es.fichajeapp.infraestructura.persistencia.VinculacionEntidad;
import es.fichajeapp.infraestructura.persistencia.VinculacionRepositorio;

/**
 * Vincular una cuenta de mensajería con un empleado mediante un código (RF-01, RN-12,
 * RN-13), y desde el panel, generar el código y desvincular (RF-11).
 */
@Service
public class VinculacionServicio {

    private final MensajesDuplicados mensajes;
    private final VinculacionRepositorio vinculaciones;
    private final CodigoVinculacionRepositorio codigos;
    private final IntentoVinculacionFallidoRepositorio intentos;
    private final EmpleadoRepositorio empleados;
    private final EmpresaRepositorio empresas;
    private final Clock reloj;
    private final ReglasCodigo reglas;
    private final GeneradorCodigo generador = new GeneradorCodigo();
    private final RegistroAccionesServicio registro;

    public VinculacionServicio(MensajesDuplicados mensajes, VinculacionRepositorio vinculaciones,
            CodigoVinculacionRepositorio codigos, IntentoVinculacionFallidoRepositorio intentos,
            EmpleadoRepositorio empleados, EmpresaRepositorio empresas, RegistroAccionesServicio registro, Clock reloj,
            @Value("${fichajeapp.codigo-vinculacion.validez}") Duration validez,
            @Value("${fichajeapp.codigo-vinculacion.intentos-max}") int intentosMax,
            @Value("${fichajeapp.codigo-vinculacion.ventana-intentos}") Duration ventanaIntentos) {
        this.mensajes = mensajes;
        this.vinculaciones = vinculaciones;
        this.codigos = codigos;
        this.intentos = intentos;
        this.empleados = empleados;
        this.empresas = empresas;
        this.registro = registro;
        this.reloj = reloj;
        this.reglas = new ReglasCodigo(validez, intentosMax, ventanaIntentos);
    }

    /** Situación de una cuenta, para decidir la respuesta del bot (plan 7.3). */
    @Transactional(readOnly = true)
    public EstadoCuenta cuenta(String canal, String idExterno) {
        Optional<VinculacionEntidad> activa =
                vinculaciones.findByCanalAndIdExternoAndDesvinculadaEnIsNull(canal, idExterno);
        if (activa.isPresent()) {
            EmpleadoEntidad empleado = empleados.findById(activa.get().getEmpleadoId()).orElseThrow();
            return new EstadoCuenta.Vinculada(empleado.getId(), empleado.getNombre(), empleado.getApellidos(),
                    !empleado.isActivo());
        }
        return vinculaciones.existsByCanalAndIdExterno(canal, idExterno)
                ? new EstadoCuenta.Desvinculada()
                : new EstadoCuenta.SinVincular();
    }

    /**
     * Intenta vincular la cuenta con el empleado del código. El intento fallido, el código
     * usado, la vinculación y el mensaje atendido se guardan en la misma transacción.
     */
    @Transactional
    public ResultadoVinculacion vincular(String canal, String idExterno, String chatExterno,
            String nombreVisible, String codigo, String idMensaje) {
        if (mensajes.yaProcesado(canal, idMensaje)) {
            return new ResultadoVinculacion.Duplicado();
        }
        ResultadoVinculacion resultado = atender(canal, idExterno, chatExterno, nombreVisible, codigo);
        mensajes.anotar(canal, idMensaje);
        return resultado;
    }

    private ResultadoVinculacion atender(String canal, String idExterno, String chatExterno,
            String nombreVisible, String codigo) {
        Optional<VinculacionEntidad> activa =
                vinculaciones.findByCanalAndIdExternoAndDesvinculadaEnIsNull(canal, idExterno);
        if (activa.isPresent()) {
            EmpleadoEntidad empleado = empleados.findById(activa.get().getEmpleadoId()).orElseThrow();
            return new ResultadoVinculacion.YaVinculada(empleado.getNombre() + " " + empleado.getApellidos());
        }

        Instant ahora = reloj.instant();
        long fallidos = intentos.countByCanalAndIdExternoAndInstanteAfter(canal, idExterno,
                reglas.inicioVentana(ahora));
        if (reglas.bloqueada(fallidos)) {
            return new ResultadoVinculacion.Bloqueada();   // no se comprueba el código
        }

        Optional<CodigoVinculacionEntidad> valido = GeneradorCodigo.normalizar(codigo)
                .flatMap(normalizado -> codigos.findByHashCodigo(GeneradorCodigo.hash(normalizado)))
                .filter(c -> reglas.valido(c.getCaducaEn(), c.getUsadoEn(), c.getAnuladoEn(), ahora));
        Optional<EmpleadoEntidad> empleado = valido
                .flatMap(c -> empleados.findById(c.getEmpleadoId()))
                .filter(EmpleadoEntidad::isActivo)
                // Un empleado tiene como mucho una cuenta activa (plan 3.2).
                .filter(e -> vinculaciones.findByEmpleadoIdAndDesvinculadaEnIsNull(e.getId()).isEmpty());

        if (empleado.isEmpty()) {
            intentos.save(new IntentoVinculacionFallidoEntidad(canal, idExterno, ahora));
            return reglas.bloqueada(fallidos + 1)
                    ? new ResultadoVinculacion.Bloqueada()
                    : new ResultadoVinculacion.CodigoNoValido();
        }

        valido.get().marcarUsado(ahora);
        vinculaciones.save(new VinculacionEntidad(empleado.get().getId(), canal, idExterno, chatExterno,
                recortar(nombreVisible, 150), ahora));
        String empresa = empresas.findById(empleado.get().getEmpresaId()).orElseThrow().getNombre();
        return new ResultadoVinculacion.Vinculada(empleado.get().getNombre(), empresa);
    }

    private static String recortar(String texto, int maximo) {
        return texto.length() <= maximo ? texto : texto.substring(0, maximo);
    }

    /** Código recién generado. Se muestra una sola vez: solo se guarda su hash (D-09, D-20). */
    public record CodigoGenerado(String codigo, Instant caducaEn) implements java.io.Serializable {
    }

    /**
     * Genera un código para un empleado activo y sin cuenta vinculada, y anula el anterior
     * (RN-12, HU-04.3). Vacío si el empleado no existe o es de otra empresa.
     */
    @Transactional
    public Optional<CodigoGenerado> generarCodigo(long empresaId, long empleadoId, long administradorId) {
        Optional<EmpleadoEntidad> empleado = empleados.findByIdAndEmpresaId(empleadoId, empresaId);
        if (empleado.isEmpty()) {
            return Optional.empty();
        }
        if (!empleado.get().isActivo()) {
            throw new OperacionNoPermitida("Este empleado está de baja: no se le puede generar un código.");
        }
        if (vinculaciones.findByEmpleadoIdAndDesvinculadaEnIsNull(empleadoId).isPresent()) {
            throw new OperacionNoPermitida("Este empleado ya tiene una cuenta vinculada. Desvincúlala antes "
                    + "de generar un código nuevo.");
        }
        Instant ahora = reloj.instant();
        codigos.findByEmpleadoIdAndUsadoEnIsNullAndAnuladoEnIsNull(empleadoId).forEach(c -> c.anular(ahora));
        String codigo = generador.generar();
        Instant caduca = reglas.caducidad(ahora);
        codigos.save(new CodigoVinculacionEntidad(empleadoId, GeneradorCodigo.hash(codigo), administradorId,
                ahora, caduca));
        registro.sobreEmpleado(administradorId, RegistroAccionesServicio.Accion.CODIGO, empleadoId);
        return Optional.of(new CodigoGenerado(codigo, caduca));
    }

    /**
     * Desvincula la cuenta del empleado (HU-04.4): ya no puede fichar y sus fichajes se
     * conservan. Devuelve {@code false} si el empleado no existe o es de otra empresa.
     */
    @Transactional
    public boolean desvincular(long empresaId, long empleadoId, long administradorId) {
        if (empleados.findByIdAndEmpresaId(empleadoId, empresaId).isEmpty()) {
            return false;
        }
        VinculacionEntidad vinculacion = vinculaciones.findByEmpleadoIdAndDesvinculadaEnIsNull(empleadoId)
                .orElseThrow(() -> new OperacionNoPermitida("Este empleado no tiene ninguna cuenta vinculada."));
        vinculacion.desvincular(administradorId, reloj.instant());
        registro.sobreEmpleado(administradorId, RegistroAccionesServicio.Accion.DESVINCULACION, empleadoId);
        return true;
    }
}
