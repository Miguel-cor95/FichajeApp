package es.fichajeapp.dominio.fichaje;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.Test;

import es.fichajeapp.dominio.fichaje.ResultadoFichaje.Motivo;

class ReglasFichajeTest {

    private static final Instant INICIO = Instant.parse("2026-11-23T07:00:00Z");
    private static final FichajeVigente ENTRADA = new FichajeVigente(1, TipoFichaje.ENTRADA, INICIO, OrigenFichaje.BOT);
    private final ReglasFichaje reglas = new ReglasFichaje();

    @Test
    void aceptaLaPrimeraEntrada() {
        ResultadoFichaje resultado = reglas.decidir(TipoFichaje.ENTRADA, INICIO, List.of());

        assertTrue(resultado.aceptado());
        assertEquals(Motivo.ENTRADA_ACEPTADA, resultado.motivo());
        assertTrue(resultado.horaInformativa().isEmpty());
    }

    @Test
    void rechazaLaDobleEntradaYDevuelveLaHoraAbierta() { // RN-01
        ResultadoFichaje resultado = reglas.decidir(TipoFichaje.ENTRADA, INICIO.plusSeconds(300), List.of(ENTRADA));

        assertFalse(resultado.aceptado());
        assertEquals(Motivo.DOBLE_ENTRADA, resultado.motivo());
        assertEquals(INICIO, resultado.horaInformativa().orElseThrow());
    }

    @Test
    void rechazaUnaSalidaSinEntrada() { // RN-02
        ResultadoFichaje resultado = reglas.decidir(TipoFichaje.SALIDA, INICIO, List.of());

        assertFalse(resultado.aceptado());
        assertEquals(Motivo.SALIDA_SIN_ENTRADA, resultado.motivo());
        assertTrue(resultado.horaInformativa().isEmpty());
    }

    @Test
    void alRepetirLaSalidaDevuelveLaHoraYaRegistrada() { // RN-02, HU-02.4
        Instant horaSalida = INICIO.plus(Duration.ofHours(8));
        FichajeVigente salida = new FichajeVigente(2, TipoFichaje.SALIDA, horaSalida, OrigenFichaje.BOT);

        ResultadoFichaje resultado = reglas.decidir(TipoFichaje.SALIDA, horaSalida.plusSeconds(1),
                List.of(ENTRADA, salida));

        assertFalse(resultado.aceptado());
        assertEquals(Motivo.SALIDA_SIN_ENTRADA, resultado.motivo());
        assertEquals(horaSalida, resultado.horaInformativa().orElseThrow());
    }

    @Test
    void aceptaLaSalidaConDieciseisHorasExactas() { // RN-04
        ResultadoFichaje resultado = reglas.decidir(TipoFichaje.SALIDA, INICIO.plus(Duration.ofHours(16)),
                List.of(ENTRADA));

        assertTrue(resultado.aceptado());
        assertEquals(Motivo.SALIDA_ACEPTADA, resultado.motivo());
        assertEquals(INICIO, resultado.horaInformativa().orElseThrow());
    }

    @Test
    void aceptaLaEntradaConAvisoSiHayUnTramoPendiente() { // RN-04
        Instant ahora = INICIO.plus(Duration.ofHours(16)).plusSeconds(1);
        ResultadoFichaje resultado = reglas.decidir(TipoFichaje.ENTRADA, ahora, List.of(ENTRADA));

        assertTrue(resultado.aceptado());
        assertEquals(Motivo.ENTRADA_CON_TRAMO_PENDIENTE, resultado.motivo());
        assertEquals(INICIO, resultado.horaInformativa().orElseThrow());
    }

    @Test
    void rechazaLaSalidaSiSoloHayUnTramoPendiente() { // RN-04
        Instant ahora = INICIO.plus(Duration.ofHours(16)).plusSeconds(1);
        ResultadoFichaje resultado = reglas.decidir(TipoFichaje.SALIDA, ahora, List.of(ENTRADA));

        assertFalse(resultado.aceptado());
        assertEquals(Motivo.SALIDA_CON_TRAMO_PENDIENTE, resultado.motivo());
        assertEquals(INICIO, resultado.horaInformativa().orElseThrow());
    }

    @Test
    void laSalidaSeAsociaAlTramoEnCursoAunqueHayaOtroPendiente() { // RN-04
        Instant segundaEntrada = INICIO.plus(Duration.ofHours(24));
        FichajeVigente abierta = new FichajeVigente(2, TipoFichaje.ENTRADA, segundaEntrada, OrigenFichaje.BOT);
        ResultadoFichaje resultado = reglas.decidir(TipoFichaje.SALIDA, segundaEntrada.plus(Duration.ofHours(8)),
                List.of(ENTRADA, abierta));

        assertTrue(resultado.aceptado());
        assertEquals(Motivo.SALIDA_ACEPTADA, resultado.motivo());
        assertEquals(segundaEntrada, resultado.horaInformativa().orElseThrow());
    }

    @Test
    void evaluaElTramoALaHoraDelMensajeSinContarEventosPosteriores() { // RN-07
        Instant horaMensaje = INICIO.plus(Duration.ofHours(8));
        FichajeVigente posterior = new FichajeVigente(2, TipoFichaje.ENTRADA,
                INICIO.plus(Duration.ofHours(24)), OrigenFichaje.BOT);

        ResultadoFichaje resultado = reglas.decidir(TipoFichaje.SALIDA, horaMensaje, List.of(ENTRADA, posterior));

        assertTrue(resultado.aceptado());
        assertEquals(INICIO, resultado.horaInformativa().orElseThrow());
    }
}
