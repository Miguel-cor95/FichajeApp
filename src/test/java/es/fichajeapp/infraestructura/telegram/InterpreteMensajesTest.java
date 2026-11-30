package es.fichajeapp.infraestructura.telegram;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** T-17: comandos, palabras de los botones y códigos (plan 7.2 y 7.3, P-13, P-15). */
class InterpreteMensajesTest {

    private final InterpreteMensajes interprete = new InterpreteMensajes("@FichajeAppBot");

    @ParameterizedTest
    @ValueSource(strings = {"Entrada", "entrada", "ENTRADA", "  entrada ", "/entrada", "/ENTRADA",
            "/entrada@FichajeAppBot", "/entrada@fichajeappbot"})
    void entrada(String texto) {
        assertThat(interprete.interpretar(texto)).isEqualTo(new Orden.FicharEntrada());
    }

    @Test
    void salidaHoySemanaYAyuda() {
        assertThat(interprete.interpretar("Salida")).isEqualTo(new Orden.FicharSalida());
        assertThat(interprete.interpretar("/salida")).isEqualTo(new Orden.FicharSalida());
        assertThat(interprete.interpretar("Hoy")).isEqualTo(new Orden.Hoy());
        assertThat(interprete.interpretar("/hoy")).isEqualTo(new Orden.Hoy());
        assertThat(interprete.interpretar("Semana")).isEqualTo(new Orden.Semana());
        assertThat(interprete.interpretar("/semana@FichajeAppBot")).isEqualTo(new Orden.Semana());
        assertThat(interprete.interpretar("/ayuda")).isEqualTo(new Orden.Ayuda());
        assertThat(interprete.interpretar("/historial")).isEqualTo(new Orden.Historial());
    }

    @Test
    void unCodigoEscritoOConElEnlaceDirecto() { // HU-01.1, P-08
        assertThat(interprete.interpretar("K7M2-QX9P")).isEqualTo(new Orden.Vincular("K7M2QX9P"));
        assertThat(interprete.interpretar("k7m2 qx9p")).isEqualTo(new Orden.Vincular("K7M2QX9P"));
        assertThat(interprete.interpretar("/start K7M2QX9P")).isEqualTo(new Orden.Vincular("K7M2QX9P"));
    }

    @Test
    void startSinCodigoValidoEsElSaludo() {
        assertThat(interprete.interpretar("/start")).isEqualTo(new Orden.Inicio());
        assertThat(interprete.interpretar("/start hola")).isEqualTo(new Orden.Inicio());
    }

    @ParameterizedTest
    @ValueSource(strings = {"hola", "quiero fichar", "entrada ya", "historial", "/borrar",
            "/entrada@OtroBot", "K7M2QX0P", " "})
    void loDemasNoSeEntiende(String texto) { // sin lenguaje natural (P-13)
        assertThat(interprete.interpretar(texto)).isEqualTo(new Orden.Desconocida());
    }

    @Test
    void unaFotoOUnaPegatinaNoTraenTexto() {
        assertThat(interprete.interpretar(null)).isEqualTo(new Orden.Desconocida());
    }

    @Test
    void sinUsuarioDelBotConfiguradoAceptaElComandoDelMenu() {
        assertThat(new InterpreteMensajes("").interpretar("/hoy@CualquierBot")).isEqualTo(new Orden.Hoy());
    }
}
