package es.fichajeapp.infraestructura.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestBuilders.formLogin;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestBuilders.logout;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.response.SecurityMockMvcResultMatchers.authenticated;
import static org.springframework.security.test.web.servlet.response.SecurityMockMvcResultMatchers.unauthenticated;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.Instant;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import es.fichajeapp.soporte.DatosPrueba;
import es.fichajeapp.soporte.RelojPrueba;
import es.fichajeapp.soporte.Sesion;

/** T-23 y T-24: inicio y cierre de sesión, CSRF y bloqueo tras 5 fallos (RF-09, RNF-04, RN-16). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class InicioSesionIT {

    private static final Instant AHORA = Instant.parse("2026-11-30T09:00:00Z");

    @Autowired MockMvc mvc;
    @Autowired DatosPrueba datos;
    @Autowired RelojPrueba reloj;

    long empresaId;
    long adminId;

    @BeforeEach
    void preparar() {
        datos.limpiar();
        empresaId = datos.crearEmpresa("Talleres Norte");
        adminId = datos.crearAdministrador(empresaId, "marta", "clave-correcta");
        reloj.fijar(AHORA);
    }

    @AfterEach
    void soltarReloj() {
        reloj.soltar();
    }

    @Test
    void sinSesionTodoLlevaAlInicioDeSesion() throws Exception {
        mvc.perform(get("/fichajes")).andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/login"));
        mvc.perform(get("/empleados")).andExpect(redirectedUrl("/login"));
        mvc.perform(get("/login")).andExpect(status().isOk())
                .andExpect(content().string(Matchers.containsString("Panel del administrador")));
        mvc.perform(get("/css/panel.css")).andExpect(status().isOk());
    }

    @Test
    void conUsuarioYContrasenaCorrectosEntraAlPanel() throws Exception { // HU-04.1
        mvc.perform(formLogin().user("marta").password("clave-correcta"))
                .andExpect(authenticated().withUsername("marta"))
                .andExpect(redirectedUrl("/fichajes"));
    }

    @Test
    void elErrorNoDiceQueFalla() throws Exception { // HU-04.1
        mvc.perform(formLogin().user("marta").password("mal"))
                .andExpect(unauthenticated()).andExpect(redirectedUrl("/login?error"));
        mvc.perform(formLogin().user("nadie").password("mal"))
                .andExpect(unauthenticated()).andExpect(redirectedUrl("/login?error"));
        mvc.perform(get("/login").param("error", ""))
                .andExpect(content().string(Matchers.containsString(
                        "Usuario o contraseña incorrectos, o cuenta bloqueada temporalmente.")));
    }

    @Test
    void conCincoFallosSeguidosQuedaBloqueadaQuinceMinutos() throws Exception { // RN-16
        for (int i = 0; i < 5; i++) {
            mvc.perform(formLogin().user("marta").password("mal")).andExpect(unauthenticated());
        }

        // Bloqueada: ni con la contraseña buena, y con el mismo mensaje.
        mvc.perform(formLogin().user("marta").password("clave-correcta"))
                .andExpect(unauthenticated()).andExpect(redirectedUrl("/login?error"));
        assertThat(datos.jdbc().queryForObject("SELECT bloqueado_hasta FROM administrador WHERE id = ?",
                java.sql.Timestamp.class, adminId)).isNotNull();

        reloj.fijar(AHORA.plus(Duration.ofMinutes(15)));
        mvc.perform(formLogin().user("marta").password("clave-correcta")).andExpect(authenticated());
    }

    @Test
    void unAciertoPoneLosFallosACero() throws Exception { // RN-16: «seguidos»
        for (int i = 0; i < 4; i++) {
            mvc.perform(formLogin().user("marta").password("mal"));
        }
        mvc.perform(formLogin().user("marta").password("clave-correcta")).andExpect(authenticated());
        mvc.perform(formLogin().user("marta").password("mal"));

        mvc.perform(formLogin().user("marta").password("clave-correcta")).andExpect(authenticated());
    }

    @Test
    void losFormulariosSinTokenCsrfSeRechazan() throws Exception { // RNF-04
        mvc.perform(post("/empleados").with(Sesion.como(adminId, empresaId, "Talleres Norte"))
                        .param("nombre", "Ana").param("apellidos", "López"))
                .andExpect(status().isForbidden());
    }

    @Test
    void cerrarSesionEsUnPostYVuelveAlInicio() throws Exception { // HU-04.6
        mvc.perform(logout()).andExpect(redirectedUrl("/login?salida")).andExpect(unauthenticated());
        mvc.perform(get("/logout").with(Sesion.como(adminId, empresaId, "Talleres Norte")))
                .andExpect(status().is4xxClientError());
        mvc.perform(post("/logout").with(csrf())).andExpect(redirectedUrl("/login?salida"));
    }
}
