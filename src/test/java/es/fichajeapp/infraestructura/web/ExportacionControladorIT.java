package es.fichajeapp.infraestructura.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalTime;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import es.fichajeapp.aplicacion.CorreccionServicio;
import es.fichajeapp.dominio.fichaje.OrigenFichaje;
import es.fichajeapp.dominio.fichaje.TipoFichaje;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpleadoRepositorio;
import es.fichajeapp.infraestructura.persistencia.FichajeEntidad;
import es.fichajeapp.infraestructura.persistencia.FichajeRepositorio;
import es.fichajeapp.soporte.DatosPrueba;
import es.fichajeapp.soporte.RelojPrueba;
import es.fichajeapp.soporte.Sesion;

/** T-29: exportación CSV (RF-14, HU-06, P-10, RNF-11). Hoy es el miércoles 25/11/2026. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ExportacionControladorIT {

    private static final Instant AHORA = Instant.parse("2026-11-25T09:00:00Z");

    @Autowired MockMvc mvc;
    @Autowired DatosPrueba datos;
    @Autowired RelojPrueba reloj;
    @Autowired EmpleadoRepositorio empleados;
    @Autowired FichajeRepositorio fichajes;
    @Autowired CorreccionServicio correcciones;

    long empresaId;
    long adminId;
    RequestPostProcessor marta;
    EmpleadoEntidad ana;
    EmpleadoEntidad luis;

    @BeforeEach
    void preparar() {
        datos.limpiar();
        empresaId = datos.crearEmpresa("Talleres Norte");
        adminId = datos.crearAdministrador(empresaId, "marta");
        marta = Sesion.como(adminId, empresaId, "Talleres Norte");
        ana = empleados.save(new EmpleadoEntidad(empresaId, "Ana", "López", null, AHORA));
        luis = empleados.save(new EmpleadoEntidad(empresaId, "=Luis", "Pérez", null, AHORA));
        reloj.fijar(AHORA);
    }

    @AfterEach
    void soltarReloj() {
        reloj.soltar();
    }

    @Test
    void unaFilaPorTramoConLasColumnasDeP10() throws Exception { // HU-06.1, HU-06.2
        FichajeEntidad entrada = guardar(ana, TipoFichaje.ENTRADA, "2026-11-23T07:05:00Z");   // lun 08:05
        guardar(ana, TipoFichaje.SALIDA, "2026-11-23T15:10:00Z");                              // 16:10
        guardar(ana, TipoFichaje.ENTRADA, "2026-11-23T21:00:00Z");                             // lun 22:00
        guardar(ana, TipoFichaje.SALIDA, "2026-11-24T05:00:00Z");                              // mar 06:00
        guardar(luis, TipoFichaje.ENTRADA, "2026-11-23T08:00:00Z");                            // pendiente
        correcciones.cambiarHora(empresaId, adminId, entrada.getId(), java.time.LocalDate.parse("2026-11-23"),
                LocalTime.parse("08:00"), "Fichó tarde");

        byte[] cuerpo = mvc.perform(get("/exportar/csv").with(marta).param("desde", "2026-11-23").param("hasta", "2026-11-29"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", containsString("text/csv")))
                .andExpect(header().string("Content-Disposition",
                        containsString("attachment; filename=\"fichajes_2026-11-23_2026-11-29.csv\"")))
                .andReturn().getResponse().getContentAsByteArray();

        // UTF-8 con BOM, para que Excel reconozca las tildes (RNF-11).
        assertThat(cuerpo).startsWith((byte) 0xEF, (byte) 0xBB, (byte) 0xBF);
        String csv = new String(cuerpo, StandardCharsets.UTF_8).substring(1);
        assertThat(csv.split("\r\n")).containsExactly(
                "Empleado;Fecha;Entrada;Salida;Duración;Estado;Corregido",
                "Ana López;23/11/2026;08:00;16:10;8:10:00;cerrado;sí",
                "Ana López;23/11/2026;22:00;24/11/2026 06:00;8:00:00;cerrado;no",
                "'=Luis Pérez;23/11/2026;09:00;;0:00:00;pendiente de salida;no");   // RN-17
    }

    @Test
    void filtraPorEmpleado() throws Exception {
        guardar(ana, TipoFichaje.ENTRADA, "2026-11-23T07:05:00Z");
        guardar(luis, TipoFichaje.ENTRADA, "2026-11-23T08:00:00Z");

        String csv = mvc.perform(get("/exportar/csv").with(marta).param("empleado", String.valueOf(ana.getId()))
                        .param("desde", "2026-11-23").param("hasta", "2026-11-23"))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);

        assertThat(csv).contains("Ana López").doesNotContain("Luis");
    }

    @Test
    void elFormularioYLasFechasObligatorias() throws Exception {
        mvc.perform(get("/exportar").with(marta))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("value=\"2026-11-23\"")))
                .andExpect(content().string(containsString("Descargar CSV")));
        mvc.perform(get("/exportar/csv").with(marta)).andExpect(status().isBadRequest());
        mvc.perform(get("/exportar/csv").with(marta).param("desde", "2026-11-29").param("hasta", "2026-11-23"))
                .andExpect(content().string(containsString("no puede ser posterior")));
    }

    @Test
    void unEmpleadoDeOtraEmpresaDa404YSusFichajesNoSalen() throws Exception { // RN-11
        long otra = datos.crearEmpresa("Panadería Atlántica");
        EmpleadoEntidad pedro = empleados.save(new EmpleadoEntidad(otra, "Pedro", "Santana", null, AHORA));
        guardar(pedro, TipoFichaje.ENTRADA, "2026-11-23T07:00:00Z");

        mvc.perform(get("/exportar/csv").with(marta).param("empleado", String.valueOf(pedro.getId()))
                .param("desde", "2026-11-23").param("hasta", "2026-11-29")).andExpect(status().isNotFound());
        String csv = mvc.perform(get("/exportar/csv").with(marta).param("desde", "2026-11-23").param("hasta", "2026-11-29"))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertThat(csv).doesNotContain("Pedro");
    }

    private FichajeEntidad guardar(EmpleadoEntidad empleado, TipoFichaje tipo, String instante) {
        Instant hora = Instant.parse(instante);
        return fichajes.save(new FichajeEntidad(empleado.getId(), tipo, hora, OrigenFichaje.BOT, hora));
    }
}
