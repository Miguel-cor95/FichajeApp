package es.fichajeapp.aplicacion;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;

import org.junit.jupiter.api.Test;

/** T-29: celdas del CSV (RN-17) y formato de la duración. */
class ExportacionServicioTest {

    @Test
    void unValorQuePareceUnaFormulaLlevaUnApostrofo() { // RN-17
        assertThat(ExportacionServicio.celda("=HYPERLINK(\"http://x\")")).isEqualTo("\"'=HYPERLINK(\"\"http://x\"\")\"");
        assertThat(ExportacionServicio.celda("+34 600")).isEqualTo("'+34 600");
        assertThat(ExportacionServicio.celda("-1")).isEqualTo("'-1");
        assertThat(ExportacionServicio.celda("@SUMA")).isEqualTo("'@SUMA");
        assertThat(ExportacionServicio.celda("Ana López")).isEqualTo("Ana López");
    }

    @Test
    void elSeparadorLasComillasYLosSaltosVanEntreComillas() {
        assertThat(ExportacionServicio.celda("López; Ana")).isEqualTo("\"López; Ana\"");
        assertThat(ExportacionServicio.celda("Ana \"la jefa\"")).isEqualTo("\"Ana \"\"la jefa\"\"\"");
        assertThat(ExportacionServicio.celda("dos\nlíneas")).isEqualTo("\"dos\nlíneas\"");
        assertThat(ExportacionServicio.celda("")).isEmpty();
    }

    @Test
    void laDuracionVaEnHorasYMinutos() {
        assertThat(ExportacionServicio.duracion(Duration.ofMinutes(485))).isEqualTo("8:05");
        assertThat(ExportacionServicio.duracion(Duration.ZERO)).isEqualTo("0:00");
        assertThat(ExportacionServicio.duracion(Duration.ofHours(9))).isEqualTo("9:00");
    }
}
