package es.fichajeapp.infraestructura.persistencia;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

/**
 * T-03 y T-04 · Decisión D-07: el usuario con el que trabaja la aplicación tiene los
 * permisos justos. La inmutabilidad (RN-09) y la conservación (RN-15) las garantiza
 * también la base de datos, no solo el código.
 *
 * <p>Las sentencias no afectan a ninguna fila (id -1 o {@code WHERE 1 = 0}): MySQL comprueba
 * el permiso antes de buscar filas, así que no hace falta preparar datos.
 */
@SpringBootTest
@ActiveProfiles("test")
class PermisosBaseDatosIT {

    /** Texto del error de MySQL (1142), que Spring deja en la causa original. */
    private static final String SIN_PERMISO = "command denied";

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void laAplicacionUsaElUsuarioFichajeapp() {
        String usuario = jdbc.queryForObject("SELECT CURRENT_USER()", String.class);
        assertThat(usuario).isEqualTo("fichajeapp@localhost");
    }

    @Test
    void noPuedeModificarUnFichaje() {
        assertThatThrownBy(() -> jdbc.update("UPDATE fichaje SET tipo = 'SALIDA' WHERE id = -1"))
                .isInstanceOf(DataAccessException.class)
                .rootCause().hasMessageContaining(SIN_PERMISO);
    }

    @Test
    void noPuedeModificarUnaCorreccion() {
        assertThatThrownBy(() -> jdbc.update("UPDATE correccion SET motivo = 'x' WHERE id = -1"))
                .isInstanceOf(DataAccessException.class)
                .rootCause().hasMessageContaining(SIN_PERMISO);
    }

    @ParameterizedTest(name = "no puede borrar en {0}")
    @ValueSource(strings = {"empresa", "administrador", "empleado", "vinculacion",
            "codigo_vinculacion", "fichaje", "correccion", "accion_admin", "aviso_tramo",
            "mensaje_procesado", "intento_vinculacion_fallido"})
    void noPuedeBorrarEnNingunaTabla(String tabla) {
        assertThatThrownBy(() -> jdbc.update("DELETE FROM " + tabla + " WHERE 1 = 0"))
                .isInstanceOf(DataAccessException.class)
                .rootCause().hasMessageContaining(SIN_PERMISO);
    }

    @Test
    void noPuedeCrearEmpresasNiCambiarTablas() {
        assertThatThrownBy(() -> jdbc.update("INSERT INTO empresa (nombre) VALUES ('x')"))
                .isInstanceOf(DataAccessException.class)
                .rootCause().hasMessageContaining(SIN_PERMISO);
        assertThatThrownBy(() -> jdbc.execute("ALTER TABLE fichaje ADD COLUMN x INT"))
                .isInstanceOf(DataAccessException.class)
                .rootCause().hasMessageContaining(SIN_PERMISO);
    }

    @Test
    void puedeInsertarFichajesYLeer() {
        List<String> permisos = jdbc.queryForList("SHOW GRANTS", String.class);
        assertThat(permisos).anySatisfy(p -> assertThat(p).contains("GRANT INSERT ON").contains("`fichaje`"));
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM fichaje", Integer.class)).isNotNull();
    }
}
