package es.fichajeapp.infraestructura.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import es.fichajeapp.dominio.fichaje.OrigenFichaje;
import es.fichajeapp.dominio.fichaje.TipoFichaje;
import es.fichajeapp.dominio.vinculacion.GeneradorCodigo;
import es.fichajeapp.infraestructura.persistencia.CodigoVinculacionEntidad;
import es.fichajeapp.infraestructura.persistencia.CodigoVinculacionRepositorio;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpleadoRepositorio;
import es.fichajeapp.infraestructura.persistencia.FichajeEntidad;
import es.fichajeapp.infraestructura.persistencia.FichajeRepositorio;
import es.fichajeapp.infraestructura.persistencia.VinculacionEntidad;
import es.fichajeapp.infraestructura.persistencia.VinculacionRepositorio;
import es.fichajeapp.soporte.DatosPrueba;
import es.fichajeapp.soporte.RelojPrueba;
import es.fichajeapp.soporte.Sesion;

/**
 * T-30: aislamiento entre empresas (RN-11, RNF-01). Con dos empresas ficticias, el
 * administrador de una recorre todas las pantallas del panel: no ve nada de la otra, y
 * cada ruta con un identificador de la otra empresa da 404, igual que uno que no existe
 * (D-21), sin cambiar nada en la base de datos.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AislamientoIT {

    private static final Instant AHORA = Instant.parse("2026-11-25T09:00:00Z");

    @Autowired MockMvc mvc;
    @Autowired DatosPrueba datos;
    @Autowired RelojPrueba reloj;
    @Autowired EmpleadoRepositorio empleados;
    @Autowired FichajeRepositorio fichajes;
    @Autowired VinculacionRepositorio vinculaciones;
    @Autowired CodigoVinculacionRepositorio codigos;

    RequestPostProcessor marta;   // Talleres Norte
    long pedro;                   // Panadería Atlántica
    long fichajePedro;

    @BeforeEach
    void preparar() {
        datos.limpiar();
        reloj.fijar(AHORA);
        long norte = datos.crearEmpresa("Talleres Norte");
        marta = Sesion.como(datos.crearAdministrador(norte, "marta"), norte, "Talleres Norte");
        empleados.save(new EmpleadoEntidad(norte, "Ana", "López", null, AHORA));

        long atlantica = datos.crearEmpresa("Panadería Atlántica", "Atlantic/Canary");
        long jorge = datos.crearAdministrador(atlantica, "jorge");
        pedro = empleados.save(new EmpleadoEntidad(atlantica, "Pedro", "Santana", "PA-01", AHORA)).getId();
        vinculaciones.save(new VinculacionEntidad(pedro, "TELEGRAM", "333", "333", "Pedro S.", AHORA));
        codigos.save(new CodigoVinculacionEntidad(pedro, GeneradorCodigo.hash("ABCD2345"), jorge, AHORA,
                AHORA.plus(Duration.ofHours(24))));
        Instant lunes = Instant.parse("2026-11-23T07:00:00Z");
        fichajePedro = fichajes.save(new FichajeEntidad(pedro, TipoFichaje.ENTRADA, lunes, OrigenFichaje.BOT, lunes))
                .getId();
        Instant viejo = Instant.parse("2026-10-02T06:00:00Z");   // pendiente fuera de fechas (HU-05.4)
        fichajes.save(new FichajeEntidad(pedro, TipoFichaje.ENTRADA, viejo, OrigenFichaje.BOT, viejo));
    }

    @AfterEach
    void soltarReloj() {
        reloj.soltar();
    }

    @Test
    void lasPantallasDeListadoNoMuestranNadaDeLaOtraEmpresa() throws Exception {
        for (String ruta : List.of("/fichajes", "/empleados", "/exportar", "/fichajes/nuevo")) {
            mvc.perform(get(ruta).with(marta))
                    .andExpect(status().isOk())
                    .andExpect(content().string(not(containsString("Pedro"))))
                    .andExpect(content().string(not(containsString("Panadería"))));
        }
        String csv = mvc.perform(get("/exportar/csv").with(marta).param("desde", "2026-10-01").param("hasta", "2026-11-30"))
                .andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        assertThat(csv).doesNotContain("Pedro");
    }

    @Test
    void cadaRutaConUnIdentificadorDeLaOtraEmpresaDa404() throws Exception {
        String e = "/empleados/" + pedro;
        String t = "/tramos/" + fichajePedro;
        List<MockHttpServletRequestBuilder> rutas = List.of(
                get(e), get(e + "/editar"), get(e + "/codigo"), get(e + "/desvincular"), get(e + "/baja"),
                post(e).param("nombre", "X").param("apellidos", "Y"),
                post(e + "/codigo"), post(e + "/desvincular"), post(e + "/baja"),
                get("/fichajes").param("empleado", String.valueOf(pedro)),
                get("/exportar/csv").param("empleado", String.valueOf(pedro))
                        .param("desde", "2026-11-23").param("hasta", "2026-11-29"),
                get(t),
                post(t + "/correcciones").param("accion", "ANULAR").param("objetivo", String.valueOf(fichajePedro))
                        .param("motivo", "x"),
                post(t + "/correcciones").param("accion", "ANADIR_SALIDA").param("fecha", "2026-11-23")
                        .param("hora", "15:00").param("motivo", "x"),
                post("/fichajes").param("empleado", String.valueOf(pedro)).param("tipo", "SALIDA")
                        .param("fecha", "2026-11-23").param("hora", "15:00").param("motivo", "x"));

        for (MockHttpServletRequestBuilder ruta : rutas) {
            mvc.perform(ruta.with(marta).with(csrf())).andExpect(status().isNotFound());
        }

        // Nada ha cambiado en la otra empresa.
        assertThat(empleados.findById(pedro)).get().satisfies(p -> {
            assertThat(p.getNombre()).isEqualTo("Pedro");
            assertThat(p.isActivo()).isTrue();
        });
        assertThat(vinculaciones.findByEmpleadoIdAndDesvinculadaEnIsNull(pedro)).isPresent();
        assertThat(codigos.findAll()).singleElement().satisfies(c -> assertThat(c.getAnuladoEn()).isNull());
        assertThat(fichajes.count()).isEqualTo(2);
        assertThat(datos.jdbc().queryForObject("SELECT COUNT(*) FROM correccion", Long.class)).isZero();
    }

    @Test
    void unIdentificadorDeOtraEmpresaDaLaMismaRespuestaQueUnoQueNoExiste() throws Exception { // D-21
        String deOtra = mvc.perform(get("/empleados/" + pedro).with(marta))
                .andExpect(status().isNotFound()).andReturn().getResponse().getContentAsString();
        String inexistente = mvc.perform(get("/empleados/999999").with(marta))
                .andExpect(status().isNotFound()).andReturn().getResponse().getContentAsString();

        assertThat(deOtra).isEqualTo(inexistente);
    }
}
