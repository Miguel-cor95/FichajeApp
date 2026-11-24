package es.fichajeapp.infraestructura.persistencia;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.TimeZone;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.ActiveProfiles;

import es.fichajeapp.dominio.fichaje.OrigenFichaje;
import es.fichajeapp.dominio.fichaje.TipoFichaje;
import es.fichajeapp.soporte.DatosPrueba;

/** T-05: las entidades coinciden con el esquema y los instantes se guardan en UTC. */
@SpringBootTest
@ActiveProfiles("test")
class RepositoriosIT {

    @Autowired DatosPrueba datos;
    @Autowired EmpleadoRepositorio empleados;
    @Autowired FichajeRepositorio fichajes;
    @Autowired VinculacionRepositorio vinculaciones;

    long empresaId;

    @BeforeEach
    void preparar() {
        datos.limpiar();
        empresaId = datos.crearEmpresa("Talleres Norte");
    }

    @Test
    void lasPruebasSeEjecutanEnHoraDeMadrid() {
        // Así la prueba siguiente demuestra que lo guardado no depende de la zona del PC.
        assertThat(TimeZone.getDefault().getID()).isEqualTo("Europe/Madrid");
    }

    @Test
    void unFichajeSeGuardaEnUtcConMicrosegundos() {
        EmpleadoEntidad ana = empleados.save(new EmpleadoEntidad(empresaId, "Ana", "López", null, Instant.now()));
        Instant instante = Instant.parse("2026-11-24T07:02:03.123456Z");   // 08:02 en Madrid

        Long id = fichajes.save(new FichajeEntidad(ana.getId(), TipoFichaje.ENTRADA, instante,
                OrigenFichaje.BOT, instante)).getId();

        assertThat(fichajes.findById(id)).get()
                .extracting(FichajeEntidad::getInstante).isEqualTo(instante);
        String enMysql = datos.jdbc().queryForObject(
                "SELECT DATE_FORMAT(instante, '%Y-%m-%d %H:%i:%s.%f') FROM fichaje WHERE id = ?",
                String.class, id);
        assertThat(enMysql).isEqualTo("2026-11-24 07:02:03.123456");
    }

    @Test
    void unEmpleadoDeOtraEmpresaNoSeEncuentra() {
        long otraEmpresa = datos.crearEmpresa("Panadería Sur");
        EmpleadoEntidad ana = empleados.save(new EmpleadoEntidad(empresaId, "Ana", "López", null, Instant.now()));

        assertThat(empleados.findByIdAndEmpresaId(ana.getId(), empresaId)).isPresent();
        assertThat(empleados.findByIdAndEmpresaId(ana.getId(), otraEmpresa)).isEmpty();   // RN-11
    }

    @Test
    void unaCuentaSoloPuedeTenerUnaVinculacionActiva() {
        long adminId = datos.crearAdministrador(empresaId, "marta");
        EmpleadoEntidad ana = empleados.save(new EmpleadoEntidad(empresaId, "Ana", "López", null, Instant.now()));
        EmpleadoEntidad luis = empleados.save(new EmpleadoEntidad(empresaId, "Luis", "Pérez", null, Instant.now()));
        VinculacionEntidad deAna = vinculaciones.save(new VinculacionEntidad(ana.getId(),
                VinculacionEntidad.CANAL_TELEGRAM, "111", "111", "Ana L.", Instant.now()));

        // RN-13: la misma cuenta no puede quedar vinculada a otro empleado.
        assertThatThrownBy(() -> vinculaciones.save(new VinculacionEntidad(luis.getId(),
                VinculacionEntidad.CANAL_TELEGRAM, "111", "111", "Ana L.", Instant.now())))
                .isInstanceOf(DataIntegrityViolationException.class);

        // Tras desvincularla, sí.
        deAna.desvincular(adminId, Instant.now());
        vinculaciones.save(deAna);
        vinculaciones.save(new VinculacionEntidad(luis.getId(),
                VinculacionEntidad.CANAL_TELEGRAM, "111", "111", "Luis P.", Instant.now()));

        assertThat(vinculaciones.findByCanalAndIdExternoAndDesvinculadaEnIsNull("TELEGRAM", "111"))
                .get().extracting(VinculacionEntidad::getEmpleadoId).isEqualTo(luis.getId());
    }
}
