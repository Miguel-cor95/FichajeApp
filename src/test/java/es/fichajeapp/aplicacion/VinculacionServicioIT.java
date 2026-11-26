package es.fichajeapp.aplicacion;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import es.fichajeapp.dominio.vinculacion.GeneradorCodigo;
import es.fichajeapp.infraestructura.persistencia.CodigoVinculacionEntidad;
import es.fichajeapp.infraestructura.persistencia.CodigoVinculacionRepositorio;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpleadoRepositorio;
import es.fichajeapp.infraestructura.persistencia.VinculacionEntidad;
import es.fichajeapp.infraestructura.persistencia.VinculacionRepositorio;
import es.fichajeapp.soporte.DatosPrueba;
import es.fichajeapp.soporte.RelojPrueba;

/** T-19: vincular una cuenta de Telegram con un código (RF-01, RN-12, RN-13). */
@SpringBootTest
@ActiveProfiles("test")
class VinculacionServicioIT {

    private static final String TELEGRAM = VinculacionEntidad.CANAL_TELEGRAM;
    private static final Instant AHORA = Instant.parse("2026-11-24T10:00:00Z");

    @Autowired VinculacionServicio servicio;
    @Autowired DatosPrueba datos;
    @Autowired RelojPrueba reloj;
    @Autowired EmpleadoRepositorio empleados;
    @Autowired VinculacionRepositorio vinculaciones;
    @Autowired CodigoVinculacionRepositorio codigos;

    long adminId;
    EmpleadoEntidad ana;
    int siguienteMensaje = 1;

    @BeforeEach
    void preparar() {
        datos.limpiar();
        long empresaId = datos.crearEmpresa("Talleres Norte");
        adminId = datos.crearAdministrador(empresaId, "marta");
        ana = empleados.save(new EmpleadoEntidad(empresaId, "Ana", "López", null, AHORA));
        reloj.fijar(AHORA);
    }

    @AfterEach
    void soltarReloj() {
        reloj.soltar();
    }

    @Test
    void conUnCodigoValidoLaCuentaQuedaVinculadaYElCodigoUsado() { // HU-01.1
        CodigoVinculacionEntidad codigo = codigo(ana, "K7M2QX9P", AHORA.minus(Duration.ofHours(1)));

        ResultadoVinculacion resultado = vincular("111", "k7m2-qx9p");

        assertThat(resultado).isEqualTo(new ResultadoVinculacion.Vinculada("Ana", "Talleres Norte"));
        assertThat(vinculaciones.findByCanalAndIdExternoAndDesvinculadaEnIsNull(TELEGRAM, "111"))
                .get().satisfies(v -> {
                    assertThat(v.getEmpleadoId()).isEqualTo(ana.getId());
                    assertThat(v.getNombreVisible()).isEqualTo("Ana L.");
                    assertThat(v.getVinculadaEn()).isEqualTo(AHORA);
                });
        assertThat(codigos.findById(codigo.getId())).get()
                .extracting(CodigoVinculacionEntidad::getUsadoEn).isEqualTo(AHORA);
        assertThat(servicio.cuenta(TELEGRAM, "111"))
                .isEqualTo(new EstadoCuenta.Vinculada(ana.getId(), "Ana", "López", false));
    }

    @Test
    void unCodigoCaducadoNoVale() { // HU-01.2
        codigo(ana, "K7M2QX9P", AHORA.minus(Duration.ofHours(24)));   // caduca justo ahora

        assertThat(vincular("111", "K7M2QX9P")).isInstanceOf(ResultadoVinculacion.CodigoNoValido.class);
        assertThat(servicio.cuenta(TELEGRAM, "111")).isInstanceOf(EstadoCuenta.SinVincular.class);
    }

    @Test
    void unCodigoYaUsadoNoVale() { // HU-01.2, RN-12
        codigo(ana, "K7M2QX9P", AHORA);
        vincular("111", "K7M2QX9P");
        vinculaciones.findByCanalAndIdExternoAndDesvinculadaEnIsNull(TELEGRAM, "111").ifPresent(v -> {
            v.desvincular(adminId, AHORA);
            vinculaciones.save(v);
        });

        assertThat(vincular("222", "K7M2QX9P")).isInstanceOf(ResultadoVinculacion.CodigoNoValido.class);
    }

    @Test
    void unCodigoAnuladoOInexistenteNoVale() { // HU-01.2, RN-12
        CodigoVinculacionEntidad anterior = codigo(ana, "K7M2QX9P", AHORA);
        anterior.anular(AHORA);
        codigos.save(anterior);

        assertThat(vincular("111", "K7M2QX9P")).isInstanceOf(ResultadoVinculacion.CodigoNoValido.class);
        assertThat(vincular("111", "ABCD2345")).isInstanceOf(ResultadoVinculacion.CodigoNoValido.class);
    }

    @Test
    void unaCuentaYaVinculadaNoGastaElCodigo() { // HU-01.4, RN-13
        EmpleadoEntidad luis = empleados.save(
                new EmpleadoEntidad(ana.getEmpresaId(), "Luis", "Pérez", null, AHORA));
        codigo(ana, "K7M2QX9P", AHORA);
        CodigoVinculacionEntidad deLuis = codigo(luis, "ABCD2345", AHORA);
        vincular("111", "K7M2QX9P");

        ResultadoVinculacion resultado = vincular("111", "ABCD2345");

        assertThat(resultado).isEqualTo(new ResultadoVinculacion.YaVinculada("Ana López"));
        assertThat(codigos.findById(deLuis.getId())).get()
                .extracting(CodigoVinculacionEntidad::getUsadoEn).isNull();
    }

    @Test
    void elQuintoFalloBloqueaYElSextoNoSeCompruebaAunqueSeaValido() { // HU-01.5, RN-12
        codigo(ana, "K7M2QX9P", AHORA);
        for (int i = 1; i <= 4; i++) {
            assertThat(vincular("111", "ABCD2345")).isInstanceOf(ResultadoVinculacion.CodigoNoValido.class);
        }

        assertThat(vincular("111", "ABCD2345")).isInstanceOf(ResultadoVinculacion.Bloqueada.class);
        assertThat(vincular("111", "K7M2QX9P")).isInstanceOf(ResultadoVinculacion.Bloqueada.class);
        assertThat(servicio.cuenta(TELEGRAM, "111")).isInstanceOf(EstadoCuenta.SinVincular.class);

        // Pasados 15 minutos desde los fallos, vuelve a poder.
        reloj.fijar(AHORA.plus(Duration.ofMinutes(15)));
        assertThat(vincular("111", "K7M2QX9P")).isInstanceOf(ResultadoVinculacion.Vinculada.class);
    }

    @Test
    void losFallosDeUnaCuentaNoBloqueanAOtra() { // RN-12
        codigo(ana, "K7M2QX9P", AHORA);
        for (int i = 1; i <= 5; i++) {
            vincular("111", "ABCD2345");
        }

        assertThat(vincular("222", "K7M2QX9P")).isInstanceOf(ResultadoVinculacion.Vinculada.class);
    }

    @Test
    void unEmpleadoDeBajaNoSePuedeVincular() { // RN-14
        codigo(ana, "K7M2QX9P", AHORA);
        ana.darDeBaja(AHORA);
        empleados.save(ana);

        assertThat(vincular("111", "K7M2QX9P")).isInstanceOf(ResultadoVinculacion.CodigoNoValido.class);
    }

    @Test
    void unaCuentaDesvinculadaPuedeVolverAVincularse() { // RN-13
        codigo(ana, "K7M2QX9P", AHORA);
        vincular("111", "K7M2QX9P");
        VinculacionEntidad primera = vinculaciones.findByCanalAndIdExternoAndDesvinculadaEnIsNull(TELEGRAM, "111")
                .orElseThrow();
        primera.desvincular(adminId, AHORA);
        vinculaciones.save(primera);
        assertThat(servicio.cuenta(TELEGRAM, "111")).isInstanceOf(EstadoCuenta.Desvinculada.class);

        codigo(ana, "ABCD2345", AHORA);

        assertThat(vincular("111", "ABCD2345")).isInstanceOf(ResultadoVinculacion.Vinculada.class);
    }

    @Test
    void elMismoMensajeDosVecesSeAtiendeUnaSolaVez() { // RN-03
        codigo(ana, "K7M2QX9P", AHORA);

        ResultadoVinculacion primero = servicio.vincular(TELEGRAM, "111", "111", "Ana L.", "K7M2QX9P", "900");
        ResultadoVinculacion segundo = servicio.vincular(TELEGRAM, "111", "111", "Ana L.", "K7M2QX9P", "900");

        assertThat(primero).isInstanceOf(ResultadoVinculacion.Vinculada.class);
        assertThat(segundo).isInstanceOf(ResultadoVinculacion.Duplicado.class);
    }

    private ResultadoVinculacion vincular(String cuenta, String codigo) {
        return servicio.vincular(TELEGRAM, cuenta, cuenta, "Ana L.", codigo, String.valueOf(siguienteMensaje++));
    }

    private CodigoVinculacionEntidad codigo(EmpleadoEntidad empleado, String codigo, Instant generado) {
        return codigos.save(new CodigoVinculacionEntidad(empleado.getId(), GeneradorCodigo.hash(codigo), adminId,
                generado, generado.plus(Duration.ofHours(24))));
    }
}
