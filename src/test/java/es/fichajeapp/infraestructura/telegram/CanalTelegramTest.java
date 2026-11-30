package es.fichajeapp.infraestructura.telegram;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.ZoneId;

import org.junit.jupiter.api.Test;

import es.fichajeapp.aplicacion.puertos.AvisoCorreccion;
import es.fichajeapp.dominio.correccion.TipoCorreccion;
import es.fichajeapp.dominio.fichaje.TipoFichaje;

/** T-33: texto del aviso de una corrección (plan 7.7, HU-08.1). */
class CanalTelegramTest {

    private static final ZoneId MADRID = ZoneId.of("Europe/Madrid");

    @Test
    void anadirLaSalida() {
        assertThat(CanalTelegram.texto(new AvisoCorreccion(1, TipoFichaje.SALIDA, TipoCorreccion.ANADIR, null,
                Instant.parse("2026-11-23T16:30:00Z"), "olvidó fichar la salida", MADRID)))
                .isEqualTo("Tu responsable ha corregido un fichaje: salida del lun 23/11, antes sin hora, "
                        + "ahora 17:30. Motivo: olvidó fichar la salida");
    }

    @Test
    void cambiarLaHora() {
        assertThat(CanalTelegram.texto(new AvisoCorreccion(1, TipoFichaje.ENTRADA, TipoCorreccion.CAMBIAR_HORA,
                Instant.parse("2026-11-23T07:05:00Z"), Instant.parse("2026-11-23T07:00:00Z"), "fichó tarde", MADRID)))
                .isEqualTo("Tu responsable ha corregido un fichaje: entrada del lun 23/11, antes 08:05, ahora 08:00. "
                        + "Motivo: fichó tarde");
    }

    @Test
    void anular() {
        assertThat(CanalTelegram.texto(new AvisoCorreccion(1, TipoFichaje.ENTRADA, TipoCorreccion.ANULAR,
                Instant.parse("2026-11-23T07:01:00Z"), null, "pulsó dos veces", MADRID)))
                .isEqualTo("Tu responsable ha anulado un fichaje: entrada del lun 23/11 a las 08:01. Ya no cuenta. "
                        + "Motivo: pulsó dos veces");
    }

    @Test
    void tramoPendiente() { // RF-20, plan 7.7
        assertThat(CanalTelegram.texto(new es.fichajeapp.aplicacion.puertos.AvisoTramoPendiente(1,
                Instant.parse("2026-11-23T07:05:00Z"), MADRID)))
                .isEqualTo("Tu entrada del lun 23/11 a las 08:05 lleva más de 16 horas sin salida. "
                        + "Pide a tu responsable que la corrija.");
    }
}
