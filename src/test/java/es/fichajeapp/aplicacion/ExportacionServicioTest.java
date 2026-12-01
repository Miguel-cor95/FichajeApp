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
    void laDuracionVaEnHorasMinutosYSegundos() {
        assertThat(ExportacionServicio.duracion(Duration.ofMinutes(485))).isEqualTo("8:05:00");
        assertThat(ExportacionServicio.duracion(Duration.ZERO)).isEqualTo("0:00:00");
        assertThat(ExportacionServicio.duracion(Duration.ofHours(9))).isEqualTo("9:00:00");
        assertThat(ExportacionServicio.duracion(Duration.ofSeconds(88))).isEqualTo("0:01:28");
    }

    /**
     * El caso que se encontró al abrir el CSV en Excel (CE-05): dos tramos de 1 min 28 s y
     * 59 s. Truncados a minutos sumaban 0:01; con los segundos suman 2 min 27 s, y el panel
     * muestra 0 h 02 min.
     */
    @Test
    void laSumaDeLasDuracionesCoincideConElTotalDelPanel() {
        Duration primero = Duration.ofSeconds(88);
        Duration segundo = Duration.ofSeconds(59);
        assertThat(ExportacionServicio.duracion(primero)).isEqualTo("0:01:28");
        assertThat(ExportacionServicio.duracion(segundo)).isEqualTo("0:00:59");
        assertThat(ExportacionServicio.duracion(primero.plus(segundo))).isEqualTo("0:02:27");
    }
}
