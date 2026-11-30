package es.fichajeapp.infraestructura.web;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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

import es.fichajeapp.dominio.fichaje.OrigenFichaje;
import es.fichajeapp.dominio.fichaje.TipoFichaje;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpleadoRepositorio;
import es.fichajeapp.infraestructura.persistencia.FichajeEntidad;
import es.fichajeapp.infraestructura.persistencia.FichajeRepositorio;
import es.fichajeapp.soporte.DatosPrueba;
import es.fichajeapp.soporte.RelojPrueba;
import es.fichajeapp.soporte.Sesion;

/**
 * T-28: listado de fichajes (RF-12, RF-13, HU-05). Hoy es el miércoles 25/11/2026 a las
 * 10:00 de Madrid; la semana actual va del lunes 23 al domingo 29.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class FichajesControladorIT {

    private static final Instant AHORA = Instant.parse("2026-11-25T09:00:00Z");

    @Autowired MockMvc mvc;
    @Autowired DatosPrueba datos;
    @Autowired RelojPrueba reloj;
    @Autowired EmpleadoRepositorio empleados;
    @Autowired FichajeRepositorio fichajes;

    long empresaId;
    RequestPostProcessor marta;
    EmpleadoEntidad ana;
    EmpleadoEntidad luis;

    @BeforeEach
    void preparar() {
        datos.limpiar();
        empresaId = datos.crearEmpresa("Talleres Norte");
        marta = Sesion.como(datos.crearAdministrador(empresaId, "marta"), empresaId, "Talleres Norte");
        ana = empleados.save(new EmpleadoEntidad(empresaId, "Ana", "López", null, AHORA));
        luis = empleados.save(new EmpleadoEntidad(empresaId, "Luis", "Pérez", null, AHORA));
        reloj.fijar(AHORA);
    }

    @AfterEach
    void soltarReloj() {
        reloj.soltar();
    }

    @Test
    void abreEnLaSemanaActualConLosTotalesDeCadaEmpleado() throws Exception { // HU-05.1
        fichar(ana, "2026-11-23T07:05:00Z", "2026-11-23T15:10:00Z");   // lun 08:05 – 16:10
        fichar(ana, "2026-11-24T07:02:00Z", "2026-11-24T13:00:00Z");   // mar 08:02 – 14:00
        entrada(ana, "2026-11-25T08:00:00Z");                          // mié 09:00, en curso
        fichar(luis, "2026-11-16T08:00:00Z", "2026-11-16T14:00:00Z");  // semana anterior: no sale

        mvc.perform(get("/fichajes").with(marta))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("value=\"2026-11-23\"")))
                .andExpect(content().string(containsString("value=\"2026-11-29\"")))
                .andExpect(content().string(containsString("08:05 – 16:10")))
                .andExpect(content().string(containsString("08:02 – 14:00")))
                .andExpect(content().string(containsString("09:00 – en curso")))
                .andExpect(content().string(containsString("Total: 15 h 03 min (provisional)")))
                .andExpect(content().string(containsString("Sin fichajes en estas fechas.")))
                .andExpect(content().string(not(containsString("lun 16/11"))));
    }

    @Test
    void filtraPorEmpleadoYFechas() throws Exception { // HU-05.2
        fichar(ana, "2026-11-23T07:05:00Z", "2026-11-23T15:10:00Z");
        fichar(luis, "2026-11-16T08:00:00Z", "2026-11-16T14:00:00Z");

        mvc.perform(get("/fichajes").with(marta).param("empleado", String.valueOf(luis.getId()))
                        .param("desde", "2026-11-16").param("hasta", "2026-11-16"))
                .andExpect(content().string(containsString("lun 16/11")))
                .andExpect(content().string(containsString("09:00 – 15:00")))
                .andExpect(content().string(containsString("Total: 6 h 00 min")))
                .andExpect(content().string(not(containsString("08:05 – 16:10"))));
    }

    @Test
    void unTurnoDeNocheSaleEnElDiaDeEntradaConLaFechaDeSalida() throws Exception { // RN-05, RNF-02
        fichar(ana, "2026-11-23T21:00:00Z", "2026-11-24T05:00:00Z");   // lun 22:00 – mar 06:00

        mvc.perform(get("/fichajes").with(marta))
                .andExpect(content().string(containsString("22:00 – 06:00 (mar 24/11)")))
                .andExpect(content().string(containsString("Total: 8 h 00 min")));
    }

    @Test
    void unTramoPendienteDeLaSemanaSaleDestacadoYNoEnElAviso() throws Exception { // HU-05.3
        entrada(ana, "2026-11-23T07:05:00Z");   // lun 08:05, sin salida

        mvc.perform(get("/fichajes").with(marta))
                .andExpect(content().string(containsString("class=\"pendiente\"")))
                .andExpect(content().string(containsString("⚠ 08:05 – PENDIENTE DE SALIDA")))
                .andExpect(content().string(not(containsString("fuera de estas fechas"))));
    }

    @Test
    void unTramoPendienteDeHaceMesesSaleEnElAvisoConSuEnlace() throws Exception { // HU-05.4, D-24
        entrada(luis, "2026-10-02T06:05:00Z");   // vie 02/10 08:05, sin salida

        mvc.perform(get("/fichajes").with(marta))
                .andExpect(content().string(containsString("Hay 1 tramo pendiente de salida fuera de estas fechas:")))
                .andExpect(content().string(containsString("Luis Pérez, vie 02/10 desde las 08:05")))
                .andExpect(content().string(containsString(
                        "/fichajes?empleado=" + luis.getId() + "&amp;desde=2026-10-02&amp;hasta=2026-10-02")));

        // Al ver ese día, el tramo sale en el listado y ya no en el aviso.
        mvc.perform(get("/fichajes").with(marta).param("empleado", String.valueOf(luis.getId()))
                        .param("desde", "2026-10-02").param("hasta", "2026-10-02"))
                .andExpect(content().string(containsString("⚠ 08:05 – PENDIENTE DE SALIDA")))
                .andExpect(content().string(not(containsString("fuera de estas fechas"))));
    }

    @Test
    void sinPendientesNoHayAviso() throws Exception {
        fichar(ana, "2026-10-02T06:00:00Z", "2026-10-02T14:00:00Z");

        mvc.perform(get("/fichajes").with(marta))
                .andExpect(content().string(not(containsString("pendiente de salida fuera"))));
    }

    @Test
    void losDeOtraEmpresaNoSalenYSuEmpleadoDa404() throws Exception { // RN-11
        long otra = datos.crearEmpresa("Panadería Atlántica");
        EmpleadoEntidad pedro = empleados.save(new EmpleadoEntidad(otra, "Pedro", "Santana", null, AHORA));
        entrada(pedro, "2026-10-02T06:05:00Z");
        fichar(pedro, "2026-11-23T07:00:00Z", "2026-11-23T15:00:00Z");

        mvc.perform(get("/fichajes").with(marta))
                .andExpect(content().string(not(containsString("Pedro"))))
                .andExpect(content().string(not(containsString("fuera de estas fechas"))));
        mvc.perform(get("/fichajes").with(marta).param("empleado", String.valueOf(pedro.getId())))
                .andExpect(status().isNotFound());
    }

    @Test
    void desdePosteriorAHastaDaUnAviso() throws Exception {
        mvc.perform(get("/fichajes").with(marta).param("desde", "2026-11-29").param("hasta", "2026-11-23"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("no puede ser posterior")));
    }

    private void fichar(EmpleadoEntidad empleado, String entrada, String salida) {
        entrada(empleado, entrada);
        Instant hora = Instant.parse(salida);
        fichajes.save(new FichajeEntidad(empleado.getId(), TipoFichaje.SALIDA, hora, OrigenFichaje.BOT, hora));
    }

    private void entrada(EmpleadoEntidad empleado, String entrada) {
        Instant hora = Instant.parse(entrada);
        fichajes.save(new FichajeEntidad(empleado.getId(), TipoFichaje.ENTRADA, hora, OrigenFichaje.BOT, hora));
    }
}
