package es.fichajeapp.infraestructura.configuracion;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * La hora actual se pide siempre a este {@link Clock} (decisión D-05), nunca con
 * {@code Instant.now()} directamente. Así las pruebas pueden fijar el reloj en una
 * medianoche, un cambio de hora o 16 horas después sin esperar.
 */
@Configuration
public class RelojConfig {

    @Bean
    Clock reloj() {
        return Clock.systemUTC();
    }
}
