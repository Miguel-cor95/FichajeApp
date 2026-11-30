package es.fichajeapp.aplicacion;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

import es.fichajeapp.aplicacion.puertos.AvisoCorreccion;
import es.fichajeapp.aplicacion.puertos.AvisoTramoPendiente;
import es.fichajeapp.aplicacion.puertos.CanalMensajeria;
import es.fichajeapp.dominio.fichaje.OrigenFichaje;
import es.fichajeapp.dominio.fichaje.TipoFichaje;
import es.fichajeapp.infraestructura.persistencia.EmpleadoEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpleadoRepositorio;
import es.fichajeapp.infraestructura.persistencia.FichajeEntidad;
import es.fichajeapp.infraestructura.persistencia.FichajeRepositorio;
import es.fichajeapp.infraestructura.persistencia.VinculacionEntidad;
import es.fichajeapp.infraestructura.persistencia.VinculacionRepositorio;
import es.fichajeapp.soporte.DatosPrueba;
import es.fichajeapp.soporte.RelojPrueba;

/** T-35: aviso de tramo pendiente de salida, una sola vez por tramo (RF-20, HU-09.3). */
@SpringBootTest
@ActiveProfiles("test")
@Import(AvisosTramosTareaIT.CanalSimulado.class)
class AvisosTramosTareaIT {

    private static final Instant ENTRADA = Instant.parse("2026-11-23T07:05:00Z");   // lun 08:05

    @TestConfiguration
    static class CanalSimulado {
        static final List<AvisoTramoPendiente> AVISOS = new CopyOnWriteArrayList<>();

        @Bean
        CanalMensajeria canalSimulado() {
            return new CanalMensajeria() {
                @Override
                public void avisarCorreccion(AvisoCorreccion aviso) {
                }

                @Override
                public void avisarTramoPendiente(AvisoTramoPendiente aviso) {
                    AVISOS.add(aviso);
                }
            };
        }
    }

    @Autowired AvisosTramosTarea tarea;
    @Autowired DatosPrueba datos;
    @Autowired RelojPrueba reloj;
    @Autowired EmpleadoRepositorio empleados;
    @Autowired FichajeRepositorio fichajes;
    @Autowired VinculacionRepositorio vinculaciones;

    EmpleadoEntidad ana;

    @BeforeEach
    void preparar() {
        datos.limpiar();
        long empresaId = datos.crearEmpresa("Talleres Norte");
        ana = empleados.save(new EmpleadoEntidad(empresaId, "Ana", "López", null, ENTRADA));
        vinculaciones.save(new VinculacionEntidad(ana.getId(), "TELEGRAM", "111", "111", "Ana L.", ENTRADA));
        fichajes.save(new FichajeEntidad(ana.getId(), TipoFichaje.ENTRADA, ENTRADA, OrigenFichaje.BOT, ENTRADA));
        CanalSimulado.AVISOS.clear();
    }

    @AfterEach
    void soltarReloj() {
        reloj.soltar();
    }

    @Test
    void conDieciseisHorasJustasTodaviaNoSeAvisa() { // RN-04
        reloj.fijar(ENTRADA.plus(Duration.ofHours(16)));

        assertThat(tarea.avisar()).isZero();
        assertThat(CanalSimulado.AVISOS).isEmpty();
    }

    @Test
    void alPasarAPendienteSeAvisaUnaSolaVez() { // HU-09.3
        reloj.fijar(ENTRADA.plus(Duration.ofHours(16)).plusSeconds(1));

        assertThat(tarea.avisar()).isEqualTo(1);
        reloj.fijar(ENTRADA.plus(Duration.ofHours(20)));
        assertThat(tarea.avisar()).isZero();

        assertThat(CanalSimulado.AVISOS).singleElement().satisfies(aviso -> {
            assertThat(aviso.empleadoId()).isEqualTo(ana.getId());
            assertThat(aviso.entrada()).isEqualTo(ENTRADA);
        });
        assertThat(datos.jdbc().queryForObject("SELECT COUNT(*) FROM aviso_tramo", Long.class)).isEqualTo(1);
    }

    @Test
    void unTramoCerradoONoAvisaDeNada() {
        Instant salida = ENTRADA.plus(Duration.ofHours(8));
        fichajes.save(new FichajeEntidad(ana.getId(), TipoFichaje.SALIDA, salida, OrigenFichaje.BOT, salida));
        reloj.fijar(ENTRADA.plus(Duration.ofHours(20)));

        assertThat(tarea.avisar()).isZero();
    }

    @Test
    void losTramosOlvidadosHaceMasDeDosDiasNoSeAvisan() { // D-26
        reloj.fijar(ENTRADA.plus(Duration.ofHours(49)));

        assertThat(tarea.avisar()).isZero();
    }

    @Test
    void sinVinculacionActivaNoSeAvisa() {
        VinculacionEntidad vinculacion = vinculaciones.findAll().getFirst();
        vinculacion.desvincular(datos.crearAdministrador(ana.getEmpresaId(), "marta"), ENTRADA);
        vinculaciones.save(vinculacion);
        reloj.fijar(ENTRADA.plus(Duration.ofHours(17)));

        assertThat(tarea.avisar()).isZero();
    }
}
