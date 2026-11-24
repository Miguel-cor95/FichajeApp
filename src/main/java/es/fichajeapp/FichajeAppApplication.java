package es.fichajeapp;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Punto de entrada de FichajeApp: registro de jornada por Telegram con panel web
 * para el administrador de cada empresa.
 */
@SpringBootApplication
public class FichajeAppApplication {

    public static void main(String[] args) {
        SpringApplication.run(FichajeAppApplication.class, args);
    }
}
