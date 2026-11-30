package es.fichajeapp.infraestructura.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.flash;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrlPattern;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.Instant;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import es.fichajeapp.aplicacion.VinculacionServicio;
import es.fichajeapp.aplicacion.VinculacionServicio.CodigoGenerado;
import es.fichajeapp.aplicacion.ResultadoVinculacion;
import es.fichajeapp.infraestructura.persistencia.CodigoVinculacionEntidad;
import es.fichajeapp.infraestructura.persistencia.CodigoVinculacionRepositorio;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpleadoRepositorio;
import es.fichajeapp.infraestructura.persistencia.VinculacionEntidad;
import es.fichajeapp.infraestructura.persistencia.VinculacionRepositorio;
import es.fichajeapp.soporte.DatosPrueba;
import es.fichajeapp.soporte.RelojPrueba;
import es.fichajeapp.soporte.Sesion;

/** T-26 y T-27: empleados, código de vinculación y desvincular desde el panel (HU-04). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = "fichajeapp.telegram.usuario-bot=FichajeAppBot")
class EmpleadosControladorIT {

    private static final Instant AHORA = Instant.parse("2026-11-30T09:00:00Z");   // 10:00 en Madrid

    @Autowired MockMvc mvc;
    @Autowired DatosPrueba datos;
    @Autowired RelojPrueba reloj;
    @Autowired EmpleadoRepositorio empleados;
    @Autowired VinculacionRepositorio vinculaciones;
    @Autowired CodigoVinculacionRepositorio codigos;
    @Autowired VinculacionServicio vinculacion;

    long empresaId;
    long adminId;
    RequestPostProcessor marta;

    @BeforeEach
    void preparar() {
        datos.limpiar();
        empresaId = datos.crearEmpresa("Talleres Norte");
        adminId = datos.crearAdministrador(empresaId, "marta");
        marta = Sesion.como(adminId, empresaId, "Talleres Norte");
        reloj.fijar(AHORA);
    }

    @AfterEach
    void soltarReloj() {
        reloj.soltar();
    }

    @Test
    void altaDeUnEmpleadoQueQuedaSinVincular() throws Exception { // HU-04.2
        MvcResult alta = mvc.perform(post("/empleados").with(marta).with(csrf())
                        .param("nombre", " Ana ").param("apellidos", "López Martín").param("identificadorInterno", "TN-001"))
                .andExpect(redirectedUrlPattern("/empleados/*"))
                .andExpect(flash().attribute("mensaje", "Empleado dado de alta."))
                .andReturn();

        EmpleadoEntidad ana = empleados.findByEmpresaIdOrderByApellidosAscNombreAsc(empresaId).getFirst();
        assertThat(alta.getResponse().getRedirectedUrl()).isEqualTo("/empleados/" + ana.getId());
        assertThat(ana.getNombre()).isEqualTo("Ana");
        assertThat(ana.isActivo()).isTrue();
        mvc.perform(get("/empleados").with(marta))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Ana López Martín")))
                .andExpect(content().string(containsString("Sin vincular")))
                .andExpect(content().string(containsString("Talleres Norte")));   // cabecera
    }

    @Test
    void unAltaSinNombreVuelveAlFormularioConElError() throws Exception {
        mvc.perform(post("/empleados").with(marta).with(csrf()).param("nombre", " ").param("apellidos", "López"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Escribe el nombre.")));
        assertThat(empleados.count()).isZero();
    }

    @Test
    void elIdentificadorInternoNoSeRepiteEnLaEmpresa() throws Exception { // plan 3.2
        empleados.save(new EmpleadoEntidad(empresaId, "Ana", "López", "TN-001", AHORA));

        mvc.perform(post("/empleados").with(marta).with(csrf())
                        .param("nombre", "Luis").param("apellidos", "Pérez").param("identificadorInterno", "tn-001"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Ya hay otro empleado con ese identificador interno.")));
        assertThat(empleados.count()).isEqualTo(1);
    }

    @Test
    void editarCambiaLosDatos() throws Exception { // RF-10
        EmpleadoEntidad ana = empleados.save(new EmpleadoEntidad(empresaId, "Ana", "López", null, AHORA));

        mvc.perform(get("/empleados/" + ana.getId() + "/editar").with(marta))
                .andExpect(content().string(containsString("value=\"Ana\"")));
        mvc.perform(post("/empleados/" + ana.getId()).with(marta).with(csrf())
                        .param("nombre", "Ana").param("apellidos", "López Martín").param("identificadorInterno", ""))
                .andExpect(redirectedUrl("/empleados/" + ana.getId()));

        assertThat(empleados.findById(ana.getId())).get()
                .extracting(EmpleadoEntidad::getApellidos).isEqualTo("López Martín");
    }

    @Test
    void elCodigoSeVeUnaSolaVezConSuCaducidadYElEnlace() throws Exception { // HU-04.3, D-20
        EmpleadoEntidad ana = empleados.save(new EmpleadoEntidad(empresaId, "Ana", "López", null, AHORA));

        MvcResult generado = mvc.perform(post("/empleados/" + ana.getId() + "/codigo").with(marta).with(csrf()))
                .andExpect(redirectedUrl("/empleados/" + ana.getId() + "/codigo"))
                .andReturn();
        CodigoGenerado codigo = (CodigoGenerado) generado.getFlashMap().get("codigo");

        mvc.perform(get("/empleados/" + ana.getId() + "/codigo").with(marta).flashAttr("codigo", codigo))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString(codigo.codigo().substring(0, 4) + "-")))
                .andExpect(content().string(containsString("Caduca el 01/12/2026 a las 10:00.")))
                .andExpect(content().string(containsString("https://t.me/FichajeAppBot?start=" + codigo.codigo())));
        // Al recargar, ya no se ve: vuelve a la ficha.
        mvc.perform(get("/empleados/" + ana.getId() + "/codigo").with(marta))
                .andExpect(redirectedUrl("/empleados/" + ana.getId()));
        mvc.perform(get("/empleados/" + ana.getId()).with(marta))
                .andExpect(content().string(containsString("Código pendiente, caduca el 01/12/2026 a las 10:00.")))
                .andExpect(content().string(not(containsString(codigo.codigo()))));

        // En la base de datos solo está el hash (D-09) y el código sirve para vincularse.
        assertThat(codigos.findAll()).singleElement()
                .extracting(CodigoVinculacionEntidad::getHashCodigo).isNotEqualTo(codigo.codigo());
        assertThat(vinculacion.vincular("TELEGRAM", "111", "111", "Ana L.", codigo.codigo(), "1"))
                .isInstanceOf(ResultadoVinculacion.Vinculada.class);
    }

    @Test
    void generarOtroCodigoAnulaElAnterior() throws Exception { // HU-04.3, RN-12
        EmpleadoEntidad ana = empleados.save(new EmpleadoEntidad(empresaId, "Ana", "López", null, AHORA));
        CodigoGenerado primero = vinculacion.generarCodigo(empresaId, ana.getId(), adminId).orElseThrow();
        CodigoGenerado segundo = vinculacion.generarCodigo(empresaId, ana.getId(), adminId).orElseThrow();

        assertThat(vinculacion.vincular("TELEGRAM", "111", "111", "Ana L.", primero.codigo(), "1"))
                .isInstanceOf(ResultadoVinculacion.CodigoNoValido.class);
        assertThat(vinculacion.vincular("TELEGRAM", "111", "111", "Ana L.", segundo.codigo(), "2"))
                .isInstanceOf(ResultadoVinculacion.Vinculada.class);
    }

    @Test
    void laFichaMuestraLaCuentaYSePuedeDesvincularConConfirmacion() throws Exception { // HU-04.4, HU-04.8, RF-21
        EmpleadoEntidad ana = empleados.save(new EmpleadoEntidad(empresaId, "Ana", "López", null, AHORA));
        vinculaciones.save(new VinculacionEntidad(ana.getId(), "TELEGRAM", "111", "111", "Ana L.",
                AHORA.minus(Duration.ofDays(1))));

        mvc.perform(get("/empleados/" + ana.getId()).with(marta))
                .andExpect(content().string(containsString("Vinculado a «Ana L.» el 29/11/2026 a las 10:00")))
                .andExpect(content().string(not(containsString("Generar código"))));
        mvc.perform(get("/empleados/" + ana.getId() + "/desvincular").with(marta))
                .andExpect(content().string(containsString("Sí, desvincular")));
        mvc.perform(post("/empleados/" + ana.getId() + "/desvincular").with(marta).with(csrf()))
                .andExpect(redirectedUrl("/empleados/" + ana.getId()))
                .andExpect(flash().attribute("mensaje", "Cuenta de Telegram desvinculada. Ya no puede fichar."));

        VinculacionEntidad desvinculada = vinculaciones.findAll().getFirst();
        assertThat(desvinculada.getDesvinculadaEn()).isEqualTo(AHORA);
        assertThat(desvinculada.getDesvinculadaPor()).isEqualTo(adminId);
        mvc.perform(get("/empleados/" + ana.getId()).with(marta))
                .andExpect(content().string(containsString("Generar código de vinculación")));
    }

    @Test
    void darDeBajaConservaLosDatosYAnulaElCodigo() throws Exception { // HU-04.5, RN-14
        EmpleadoEntidad ana = empleados.save(new EmpleadoEntidad(empresaId, "Ana", "López", null, AHORA));
        CodigoGenerado codigo = vinculacion.generarCodigo(empresaId, ana.getId(), adminId).orElseThrow();

        mvc.perform(get("/empleados/" + ana.getId() + "/baja").with(marta))
                .andExpect(content().string(containsString("Sí, dar de baja")));
        mvc.perform(post("/empleados/" + ana.getId() + "/baja").with(marta).with(csrf()))
                .andExpect(redirectedUrl("/empleados/" + ana.getId()));

        assertThat(empleados.findById(ana.getId())).get().satisfies(e -> {
            assertThat(e.isActivo()).isFalse();
            assertThat(e.getDadoDeBajaEn()).isEqualTo(AHORA);
        });
        assertThat(vinculacion.vincular("TELEGRAM", "111", "111", "Ana L.", codigo.codigo(), "1"))
                .isInstanceOf(ResultadoVinculacion.CodigoNoValido.class);
        // Sin botones de código ni de baja (HU-04.5), y no hay forma de borrar.
        mvc.perform(get("/empleados/" + ana.getId()).with(marta))
                .andExpect(content().string(not(containsString("Generar código"))))
                .andExpect(content().string(not(containsString("Dar de baja"))))
                .andExpect(content().string(not(containsString("Borrar"))));
        mvc.perform(post("/empleados/" + ana.getId() + "/codigo").with(marta).with(csrf()))
                .andExpect(flash().attribute("error", containsString("está de baja")));
    }

    @Test
    void unEmpleadoDeOtraEmpresaDa404() throws Exception { // RN-11, D-21
        long otra = datos.crearEmpresa("Panadería Atlántica");
        EmpleadoEntidad pedro = empleados.save(new EmpleadoEntidad(otra, "Pedro", "Santana", null, AHORA));
        String ruta = "/empleados/" + pedro.getId();

        mvc.perform(get(ruta).with(marta)).andExpect(status().isNotFound());
        mvc.perform(get(ruta + "/editar").with(marta)).andExpect(status().isNotFound());
        mvc.perform(post(ruta + "/codigo").with(marta).with(csrf())).andExpect(status().isNotFound());
        mvc.perform(post(ruta + "/baja").with(marta).with(csrf())).andExpect(status().isNotFound());
        mvc.perform(get("/empleados").with(marta)).andExpect(content().string(not(containsString("Pedro"))));
        assertThat(empleados.findById(pedro.getId())).get().extracting(EmpleadoEntidad::isActivo).isEqualTo(true);
        assertThat(codigos.count()).isZero();
    }
}
