package es.fichajeapp.dominio.fichaje;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import org.junit.jupiter.api.Test;

class CalculadoraJornadasTest {

    private static final ZoneId MADRID = ZoneId.of("Europe/Madrid");
    private final CalculadoraJornadas calculadora = new CalculadoraJornadas();

    @Test
    void unTurnoDeNocheCuentaEnteroEnElDiaDeEntrada() { // RN-05
        Jornada jornada = turnoDeNoche("2026-11-23", "2026-11-24");

        assertEquals(LocalDate.parse("2026-11-23"), jornada.fecha());
        assertEquals(Duration.ofHours(8), jornada.total());
        assertFalse(jornada.totalProvisional());
    }

    @Test
    void alAdelantarElRelojElTurnoDuraSieteHoras() { // RN-06
        assertEquals(Duration.ofHours(7), turnoDeNoche("2026-03-28", "2026-03-29").total());
    }

    @Test
    void alRetrasarElRelojElTurnoDuraNueveHoras() { // RN-06
        assertEquals(Duration.ofHours(9), turnoDeNoche("2026-10-24", "2026-10-25").total());
    }

    @Test
    void elTramoSigueEnCursoConDieciseisHorasYQuedaPendienteUnSegundoDespues() { // RN-04, HU-03
        Instant inicio = Instant.parse("2026-11-23T07:00:00Z");
        List<FichajeVigente> fichajes = List.of(evento(1, TipoFichaje.ENTRADA, inicio));
        Instant limite = inicio.plus(Duration.ofHours(16));

        Jornada enCurso = calculadora.calcular(fichajes, MADRID, limite).getFirst();
        assertEquals(EstadoTramo.EN_CURSO, enCurso.tramos().getFirst().estado());
        assertEquals(Duration.ofHours(16), enCurso.total());
        assertTrue(enCurso.totalProvisional());

        Jornada pendiente = calculadora.calcular(fichajes, MADRID, limite.plusSeconds(1)).getFirst();
        assertEquals(EstadoTramo.PENDIENTE_DE_SALIDA, pendiente.tramos().getFirst().estado());
        assertTrue(pendiente.tramos().getFirst().salida().isEmpty());
        assertEquals(Duration.ZERO, pendiente.total());
        assertFalse(pendiente.totalProvisional());
    }

    @Test
    void unaSalidaCierraLaEntradaMasRecienteYConservaLaAnteriorPendiente() { // RN-04
        Instant inicio = Instant.parse("2026-11-23T07:00:00Z");
        Instant nuevaEntrada = inicio.plus(Duration.ofHours(24));
        Instant salida = nuevaEntrada.plus(Duration.ofHours(8));
        List<FichajeVigente> fichajes = List.of(evento(3, TipoFichaje.SALIDA, salida),
                evento(1, TipoFichaje.ENTRADA, inicio), evento(2, TipoFichaje.ENTRADA, nuevaEntrada));

        List<Jornada> jornadas = calculadora.calcular(fichajes, MADRID, salida);

        assertEquals(EstadoTramo.PENDIENTE_DE_SALIDA, jornadas.getFirst().tramos().getFirst().estado());
        assertEquals(Duration.ZERO, jornadas.getFirst().total());
        assertEquals(EstadoTramo.CERRADO, jornadas.getLast().tramos().getFirst().estado());
        assertEquals(Duration.ofHours(8), jornadas.getLast().total());
    }

    @Test
    void laFechaDeEntradaDependeDeLaZonaDeLaEmpresa() { // RN-05, P-05
        Instant entrada = Instant.parse("2026-11-23T23:30:00Z");
        Instant salida = entrada.plus(Duration.ofHours(2));
        List<FichajeVigente> fichajes = List.of(evento(1, TipoFichaje.ENTRADA, entrada),
                evento(2, TipoFichaje.SALIDA, salida));

        assertEquals(LocalDate.parse("2026-11-24"), calculadora.calcular(fichajes, MADRID, salida).getFirst().fecha());
        assertEquals(LocalDate.parse("2026-11-23"),
                calculadora.calcular(fichajes, ZoneId.of("Atlantic/Canary"), salida).getFirst().fecha());
    }

    @Test
    void losFichajesDelMismoSegundoSeOrdenanPorIdentificador() {
        Instant instante = Instant.parse("2026-11-23T07:00:00Z");
        FichajeVigente entrada = evento(1, TipoFichaje.ENTRADA, instante);
        FichajeVigente salida = evento(2, TipoFichaje.SALIDA, instante);

        Tramo tramo = calculadora.calcular(List.of(salida, entrada), MADRID, instante)
                .getFirst().tramos().getFirst();

        assertEquals(EstadoTramo.CERRADO, tramo.estado());
        assertEquals(salida, tramo.salida().orElseThrow());
        assertEquals(Duration.ZERO, tramo.duracion());
    }

    private Jornada turnoDeNoche(String fechaEntrada, String fechaSalida) {
        Instant entrada = LocalDate.parse(fechaEntrada).atTime(22, 0).atZone(MADRID).toInstant();
        Instant salida = LocalDate.parse(fechaSalida).atTime(6, 0).atZone(MADRID).toInstant();
        return calculadora.calcular(List.of(evento(1, TipoFichaje.ENTRADA, entrada),
                evento(2, TipoFichaje.SALIDA, salida)), MADRID, salida).getFirst();
    }

    private static FichajeVigente evento(long id, TipoFichaje tipo, Instant instante) {
        return new FichajeVigente(id, tipo, instante, OrigenFichaje.BOT);
    }
}
