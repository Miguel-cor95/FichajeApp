package es.fichajeapp.aplicacion;

import java.time.Instant;
import java.time.ZoneId;
import java.util.Optional;

import es.fichajeapp.dominio.fichaje.Jornada;
import es.fichajeapp.dominio.fichaje.ResultadoFichaje;
import es.fichajeapp.dominio.fichaje.Tramo;

/** Lo que necesita el canal para responder a un intento de fichaje (RF-06, plan 7.5). */
public sealed interface ResultadoFichar {

    /** El mensaje ya se había atendido: no se guarda nada ni se responde (RN-03). */
    record Duplicado() implements ResultadoFichar {
    }

    /** La cuenta no tiene una vinculación activa (RN-14). */
    record SinVinculacion() implements ResultadoFichar {
    }

    /** El empleado está de baja: no se registra nada (RN-14, HU-02.8). */
    record DeBaja() implements ResultadoFichar {
    }

    /**
     * Las reglas han decidido. Si se ha aceptado una salida, {@code tramo} es el que
     * cierra y {@code jornada} la del día de su entrada, para dar el total (RN-05).
     */
    record Decidido(ResultadoFichaje resultado, Instant instante, ZoneId zonaEmpresa,
            Optional<Tramo> tramo, Optional<Jornada> jornada) implements ResultadoFichar {
    }
}
