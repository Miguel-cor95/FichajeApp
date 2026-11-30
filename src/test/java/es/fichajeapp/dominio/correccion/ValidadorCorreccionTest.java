package es.fichajeapp.dominio.correccion;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;

import es.fichajeapp.dominio.fichaje.FichajeVigente;
import es.fichajeapp.dominio.fichaje.OrigenFichaje;
import es.fichajeapp.dominio.fichaje.TipoFichaje;

/** T-31: coherencia de las correcciones (RN-10). Horas en UTC. */
class ValidadorCorreccionTest {

    private static final Instant AHORA = Instant.parse("2026-11-25T12:00:00Z");
    private final ValidadorCorreccion validador = new ValidadorCorreccion();

    @Test
    void anadirLaSalidaDeUnTramoPendienteSeAcepta() { // HU-07.1
        List<FichajeVigente> antes = List.of(entrada(1, "2026-11-23T07:05:00Z"), entrada(2, "2026-11-24T07:00:00Z"),
                salida(3, "2026-11-24T15:00:00Z"));
        List<FichajeVigente> despues = con(antes, salida(4, "2026-11-23T16:30:00Z"));

        assertThat(validador.validar(antes, despues, "Olvidó fichar la salida", AHORA)).isEmpty();
    }

    @Test
    void sinMotivoNoSeGuarda() { // HU-07.4
        List<FichajeVigente> antes = List.of(entrada(1, "2026-11-23T07:05:00Z"));
        assertThat(validador.validar(antes, con(antes, salida(2, "2026-11-23T15:00:00Z")), "  ", AHORA))
                .contains("Escribe el motivo de la corrección.");
    }

    @Test
    void unaSalidaAnteriorASuEntradaSeRechaza() { // RN-10
        List<FichajeVigente> antes = List.of(entrada(1, "2026-11-23T07:05:00Z"));
        assertThat(validador.validar(antes, con(antes, salida(2, "2026-11-23T06:00:00Z")), "error", AHORA))
                .contains("Quedaría una salida sin su entrada.");
    }

    @Test
    void dosTramosSolapadosSeRechazan() { // RN-10
        List<FichajeVigente> antes = List.of(entrada(1, "2026-11-23T07:00:00Z"), salida(2, "2026-11-23T15:00:00Z"));
        List<FichajeVigente> despues = con(antes, entrada(3, "2026-11-23T10:00:00Z"));

        assertThat(validador.validar(antes, despues, "omitido", AHORA)).get().asString().contains("solapados");
    }

    @Test
    void nadaEnElFuturo() { // RN-10
        List<FichajeVigente> antes = List.of(entrada(1, "2026-11-25T07:00:00Z"));
        assertThat(validador.validar(antes, con(antes, salida(2, "2026-11-25T15:00:00Z")), "salida", AHORA))
                .contains("No se puede poner un fichaje en el futuro.");
    }

    @Test
    void anularUnaEntradaPulsadaPorErrorSeAcepta() { // HU-07.3
        List<FichajeVigente> antes = List.of(entrada(1, "2026-11-23T07:00:00Z"), entrada(2, "2026-11-23T07:01:00Z"),
                salida(3, "2026-11-23T15:00:00Z"));
        List<FichajeVigente> despues = List.of(entrada(1, "2026-11-23T07:00:00Z"), salida(3, "2026-11-23T15:00:00Z"));

        assertThat(validador.validar(antes, despues, "Pulsó dos veces", AHORA)).isEmpty();
    }

    @Test
    void anularUnaSalidaQueDejaDosTramosAbiertosSeRechaza() { // RN-10: como mucho un tramo abierto
        List<FichajeVigente> antes = List.of(entrada(1, "2026-11-23T07:00:00Z"), salida(2, "2026-11-23T15:00:00Z"),
                entrada(3, "2026-11-24T07:00:00Z"));
        List<FichajeVigente> despues = List.of(entrada(1, "2026-11-23T07:00:00Z"), entrada(3, "2026-11-24T07:00:00Z"));

        assertThat(validador.validar(antes, despues, "error", AHORA)).isPresent();
    }

    @Test
    void unProblemaQueYaEstabaNoImpideCorregirOtraCosa() {
        // Dos tramos pendientes seguidos (RN-04): se corrige el primero; el segundo sigue igual.
        List<FichajeVigente> antes = List.of(entrada(1, "2026-11-20T07:00:00Z"), entrada(2, "2026-11-21T07:00:00Z"),
                entrada(3, "2026-11-24T07:00:00Z"));
        List<FichajeVigente> despues = con(antes, salida(4, "2026-11-20T15:00:00Z"));

        assertThat(validador.validar(antes, despues, "olvidó la salida", AHORA)).isEmpty();
    }

    private static List<FichajeVigente> con(List<FichajeVigente> antes, FichajeVigente nuevo) {
        List<FichajeVigente> despues = new ArrayList<>(antes);
        despues.add(nuevo);
        return despues;
    }

    private static FichajeVigente entrada(long id, String instante) {
        return new FichajeVigente(id, TipoFichaje.ENTRADA, Instant.parse(instante), OrigenFichaje.BOT);
    }

    private static FichajeVigente salida(long id, String instante) {
        return new FichajeVigente(id, TipoFichaje.SALIDA, Instant.parse(instante), OrigenFichaje.BOT);
    }
}
