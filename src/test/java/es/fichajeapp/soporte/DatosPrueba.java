package es.fichajeapp.soporte;

import java.util.List;

import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Component;

/**
 * Prepara datos para las pruebas de integración con el usuario de Flyway
 * (fichajeapp_migra). El usuario de la aplicación no puede crear empresas ni
 * administradores, ni borrar nada (D-07), así que eso se hace por aquí.
 */
@Component
public class DatosPrueba {

    /** Tablas en un orden que respeta las claves ajenas al vaciarlas (hijas primero). */
    private static final List<String> TABLAS = List.of(
            "aviso_tramo", "correccion", "fichaje", "accion_admin", "codigo_vinculacion",
            "vinculacion", "empleado", "administrador", "empresa", "mensaje_procesado",
            "intento_vinculacion_fallido");

    private final JdbcTemplate jdbc;

    public DatosPrueba(Environment entorno) {
        DriverManagerDataSource ds = new DriverManagerDataSource(
                entorno.getRequiredProperty("spring.datasource.url"),
                entorno.getRequiredProperty("spring.flyway.user"),
                entorno.getRequiredProperty("spring.flyway.password"));
        this.jdbc = new JdbcTemplate(ds);
    }

    /** Vacía todas las tablas (solo en fichajeapp_test). */
    public void limpiar() {
        String base = jdbc.queryForObject("SELECT DATABASE()", String.class);
        if (!"fichajeapp_test".equals(base)) {
            throw new IllegalStateException("Solo se vacía la base de pruebas, no " + base);
        }
        TABLAS.forEach(t -> jdbc.execute("DELETE FROM " + t));
    }

    public long crearEmpresa(String nombre) {
        return insertar("INSERT INTO empresa (nombre) VALUES (?)", nombre);
    }

    public long crearEmpresa(String nombre, String zonaHoraria) {
        return insertar("INSERT INTO empresa (nombre, zona_horaria) VALUES (?, ?)", nombre, zonaHoraria);
    }

    /** Administrador con un hash cualquiera: las pruebas de inicio de sesión ponen el suyo. */
    public long crearAdministrador(long empresaId, String usuario) {
        return insertar("INSERT INTO administrador (empresa_id, usuario, hash_contrasena, nombre) "
                + "VALUES (?, ?, '{noop}x', ?)", empresaId, usuario, usuario);
    }

    /** Administrador con una contraseña conocida, para las pruebas de inicio de sesión. */
    public long crearAdministrador(long empresaId, String usuario, String contrasenaEnClaro) {
        return insertar("INSERT INTO administrador (empresa_id, usuario, hash_contrasena, nombre) "
                + "VALUES (?, ?, ?, ?)", empresaId, usuario, "{noop}" + contrasenaEnClaro, usuario);
    }

    /** Para leer columnas tal como las guarda MySQL. */
    public JdbcTemplate jdbc() {
        return jdbc;
    }

    private long insertar(String sql, Object... parametros) {
        GeneratedKeyHolder clave = new GeneratedKeyHolder();
        jdbc.update(con -> {
            var ps = con.prepareStatement(sql, java.sql.Statement.RETURN_GENERATED_KEYS);
            for (int i = 0; i < parametros.length; i++) {
                ps.setObject(i + 1, parametros[i]);
            }
            return ps;
        }, clave);
        return clave.getKey().longValue();
    }
}
