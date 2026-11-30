package es.fichajeapp.infraestructura.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpleadoRepositorio;
import es.fichajeapp.infraestructura.persistencia.VinculacionEntidad;
import es.fichajeapp.infraestructura.persistencia.VinculacionRepositorio;
import es.fichajeapp.soporte.DatosPrueba;
import es.fichajeapp.soporte.RelojPrueba;
import es.fichajeapp.soporte.Sesion;

/** T-36: registro de las acciones del administrador y su pantalla (RF-22, HU-04.9). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RegistroAccionesIT {

    private static final Instant AHORA = Instant.parse("2026-11-30T09:00:00Z");   // 10:00 en Madrid

    @Autowired MockMvc mvc;
    @Autowired DatosPrueba datos;
    @Autowired RelojPrueba reloj;
    @Autowired EmpleadoRepositorio empleados;
    @Autowired VinculacionRepositorio vinculaciones;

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
    void cadaAccionQuedaAnotadaConSuAutorYSuFecha() throws Exception {
        mvc.perform(post("/empleados").with(marta).with(csrf()).param("nombre", "Ana").param("apellidos", "López"));
        long ana = empleados.findAll().getFirst().getId();
        String e = "/empleados/" + ana;
        mvc.perform(post(e).with(marta).with(csrf()).param("nombre", "Ana").param("apellidos", "López Martín"));
        mvc.perform(post(e + "/codigo").with(marta).with(csrf()));
        vinculaciones.save(new VinculacionEntidad(ana, "TELEGRAM", "111", "111", "Ana L.", AHORA));
        mvc.perform(post(e + "/desvincular").with(marta).with(csrf()));
        mvc.perform(post(e + "/baja").with(marta).with(csrf()));
        mvc.perform(get("/exportar/csv").with(marta).param("desde", "2026-11-23").param("hasta", "2026-11-29"));

        assertThat(datos.jdbc().queryForList("SELECT accion FROM accion_admin ORDER BY id", String.class))
                .containsExactly("ALTA", "EDICION", "CODIGO", "DESVINCULACION", "BAJA", "EXPORTACION");
        mvc.perform(get("/acciones").with(marta))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Alta de empleado")))
                .andExpect(content().string(containsString("Código de vinculación generado")))
                .andExpect(content().string(containsString("Cuenta de Telegram desvinculada")))
                .andExpect(content().string(containsString("Ana López Martín")))
                .andExpect(content().string(containsString("del 23/11/2026 al 29/11/2026, todos")))
                .andExpect(content().string(containsString("30/11/2026 a las 10:00")))
                .andExpect(content().string(containsString("marta")));
    }

    @Test
    void unaAccionRechazadaNoSeAnota() throws Exception {
        long ana = empleados.save(new EmpleadoEntidad(empresaId, "Ana", "López", null, AHORA)).getId();
        mvc.perform(post("/empleados/" + ana + "/desvincular").with(marta).with(csrf()));   // no tiene cuenta
        mvc.perform(post("/empleados").with(marta).with(csrf()).param("nombre", "").param("apellidos", "X"));

        assertThat(datos.jdbc().queryForObject("SELECT COUNT(*) FROM accion_admin", Long.class)).isZero();
    }

    @Test
    void soloSeVenLasAccionesDeLaPropiaEmpresa() throws Exception { // RN-11
        long otra = datos.crearEmpresa("Panadería Atlántica");
        RequestPostProcessor jorge = Sesion.como(datos.crearAdministrador(otra, "jorge"), otra, "Panadería Atlántica");
        mvc.perform(post("/empleados").with(jorge).with(csrf()).param("nombre", "Pedro").param("apellidos", "Santana"));

        mvc.perform(get("/acciones").with(marta))
                .andExpect(content().string(not(containsString("Pedro"))))
                .andExpect(content().string(containsString("Todavía no hay ninguna acción.")));
    }
}
