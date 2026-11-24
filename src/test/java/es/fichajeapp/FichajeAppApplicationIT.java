package es.fichajeapp;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

/**
 * T-01 y T-02: la aplicación arranca con el perfil de pruebas contra MySQL real,
 * sin token de Telegram.
 */
@SpringBootTest
@ActiveProfiles("test")
class FichajeAppApplicationIT {

    @Test
    void arrancaElContexto() {
        // Si el contexto no arranca (configuración, conexión a MySQL o Flyway), la prueba falla.
    }
}
