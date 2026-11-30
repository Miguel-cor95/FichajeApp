package es.fichajeapp.infraestructura.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.flash;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrlPattern;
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

import es.fichajeapp.dominio.fichaje.OrigenFichaje;
import es.fichajeapp.dominio.fichaje.TipoFichaje;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpleadoRepositorio;
import es.fichajeapp.infraestructura.persistencia.FichajeEntidad;
import es.fichajeapp.infraestructura.persistencia.FichajeRepositorio;
import es.fichajeapp.soporte.DatosPrueba;
import es.fichajeapp.soporte.RelojPrueba;
import es.fichajeapp.soporte.Sesion;

/** T-32: pantallas de corrección e historial de un tramo, y añadir un fichaje omitido (RF-16, RF-17). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CorreccionesControladorIT {

    private static final Instant AHORA = Instant.parse("2026-11-24T19:00:00Z");

    @Autowired MockMvc mvc;
    @Autowired DatosPrueba datos;
    @Autowired RelojPrueba reloj;
    @Autowired EmpleadoRepositorio empleados;
    @Autowired FichajeRepositorio fichajes;

    long empresaId;
    RequestPostProcessor marta;
    EmpleadoEntidad luis;
    FichajeEntidad entrada;

    @BeforeEach
    void preparar() {
        datos.limpiar();
        empresaId = datos.crearEmpresa("Talleres Norte");
        marta = Sesion.como(datos.crearAdministrador(empresaId, "marta"), empresaId, "Talleres Norte");
        luis = empleados.save(new EmpleadoEntidad(empresaId, "Luis", "Pérez", null, AHORA));
        Instant lunes = Instant.parse("2026-11-23T07:05:00Z");
        entrada = fichajes.save(new FichajeEntidad(luis.getId(), TipoFichaje.ENTRADA, lunes, OrigenFichaje.BOT, lunes));
        reloj.fijar(AHORA);
    }

    @AfterEach
    void soltarReloj() {
        reloj.soltar();
    }

    @Test
    void elTramoPendienteSeCorrigeAnadiendoLaSalidaYQuedaEnElHistorial() throws Exception { // HU-07.1
        String ruta = "/tramos/" + entrada.getId();
        mvc.perform(get(ruta).with(marta))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("PENDIENTE DE SALIDA")))
                .andExpect(content().string(containsString("Añadir la salida")));

        mvc.perform(post(ruta + "/correcciones").with(marta).with(csrf()).param("accion", "ANADIR_SALIDA")
                        .param("fecha", "2026-11-23").param("hora", "17:30").param("motivo", "Olvidó fichar la salida"))
                .andExpect(redirectedUrl(ruta))
                .andExpect(flash().attribute("mensaje", "Corrección guardada."));

        mvc.perform(get(ruta).with(marta))
                .andExpect(content().string(containsString("08:05 – 17:30")))
                .andExpect(content().string(containsString("Olvidó fichar la salida")))
                .andExpect(content().string(containsString("Añadido")))
                .andExpect(content().string(containsString("sin hora")));
        mvc.perform(get("/fichajes").with(marta).param("desde", "2026-11-23").param("hasta", "2026-11-23"))
                .andExpect(content().string(containsString("(corregido)")));
    }

    @Test
    void sinMotivoVuelveConElRechazo() throws Exception { // HU-07.4
        mvc.perform(post("/tramos/" + entrada.getId() + "/correcciones").with(marta).with(csrf())
                        .param("accion", "CAMBIAR_HORA").param("objetivo", String.valueOf(entrada.getId()))
                        .param("fecha", "2026-11-23").param("hora", "08:00").param("motivo", ""))
                .andExpect(flash().attribute("error", "No se ha guardado: Escribe el motivo de la corrección."));
        assertThat(datos.jdbc().queryForObject("SELECT COUNT(*) FROM correccion", Long.class)).isZero();
    }

    @Test
    void anadirUnFichajeOmitido() throws Exception { // RF-16
        mvc.perform(get("/fichajes/nuevo").with(marta).param("empleado", String.valueOf(luis.getId())))
                .andExpect(status().isOk()).andExpect(content().string(containsString("Añadir un fichaje omitido")));

        mvc.perform(post("/fichajes").with(marta).with(csrf()).param("empleado", String.valueOf(luis.getId()))
                        .param("tipo", "SALIDA").param("fecha", "2026-11-23").param("hora", "15:00")
                        .param("motivo", "Olvidó la salida"))
                .andExpect(redirectedUrlPattern("/tramos/*"))
                .andExpect(flash().attribute("mensaje", "Fichaje añadido."));
        assertThat(fichajes.count()).isEqualTo(2);
    }

    @Test
    void unTramoDeOtraEmpresaDa404() throws Exception { // RN-11
        long otra = datos.crearEmpresa("Panadería Atlántica");
        EmpleadoEntidad pedro = empleados.save(new EmpleadoEntidad(otra, "Pedro", "Santana", null, AHORA));
        FichajeEntidad suyo = fichajes.save(new FichajeEntidad(pedro.getId(), TipoFichaje.ENTRADA, AHORA,
                OrigenFichaje.BOT, AHORA));

        mvc.perform(get("/tramos/" + suyo.getId()).with(marta)).andExpect(status().isNotFound());
        mvc.perform(post("/tramos/" + suyo.getId() + "/correcciones").with(marta).with(csrf())
                .param("accion", "ANULAR").param("objetivo", String.valueOf(suyo.getId())).param("motivo", "x"))
                .andExpect(status().isNotFound());
        mvc.perform(post("/fichajes").with(marta).with(csrf()).param("empleado", String.valueOf(pedro.getId()))
                        .param("tipo", "SALIDA").param("fecha", "2026-11-24").param("hora", "15:00").param("motivo", "x"))
                .andExpect(status().isNotFound());
    }
}
