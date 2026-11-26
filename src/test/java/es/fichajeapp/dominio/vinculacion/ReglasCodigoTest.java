package es.fichajeapp.dominio.vinculacion;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;

import org.junit.jupiter.api.Test;

/** T-18: reglas del código de vinculación (RN-12). */
class ReglasCodigoTest {

    private static final Instant GENERADO = Instant.parse("2026-11-24T09:30:00Z");
    private final ReglasCodigo reglas = new ReglasCodigo(Duration.ofHours(24), 5, Duration.ofMinutes(15));

    @Test
    void caducaALas24Horas() {
        Instant caduca = reglas.caducidad(GENERADO);

        assertThat(caduca).isEqualTo(Instant.parse("2026-11-25T09:30:00Z"));
        assertThat(reglas.valido(caduca, null, null, caduca.minusSeconds(1))).isTrue();
        assertThat(reglas.valido(caduca, null, null, caduca)).isFalse();
    }

    @Test
    void unCodigoUsadoOAnuladoYaNoVale() {
        Instant caduca = reglas.caducidad(GENERADO);
        Instant ahora = GENERADO.plusSeconds(60);

        assertThat(reglas.valido(caduca, ahora, null, ahora)).isFalse();
        assertThat(reglas.valido(caduca, null, ahora, ahora)).isFalse();
    }

    @Test
    void conCincoFallosEnQuinceMinutosLaCuentaQuedaBloqueada() {
        Instant ahora = Instant.parse("2026-11-24T10:00:00Z");

        assertThat(reglas.inicioVentana(ahora)).isEqualTo(Instant.parse("2026-11-24T09:45:00Z"));
        assertThat(reglas.bloqueada(4)).isFalse();
        assertThat(reglas.bloqueada(5)).isTrue();
    }
}
