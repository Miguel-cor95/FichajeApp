package es.fichajeapp.dominio.fichaje;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

/** Una entrada con su salida, si existe, y las horas que aporta a la jornada. */
public record Tramo(FichajeVigente entrada, Optional<FichajeVigente> salida,
        EstadoTramo estado, Duration duracion) {

    private static final Duration UMBRAL_PENDIENTE = Duration.ofHours(16);

    static Tramo cerrado(FichajeVigente entrada, FichajeVigente salida) {
        return new Tramo(entrada, Optional.of(salida), EstadoTramo.CERRADO,
                Duration.between(entrada.instante(), salida.instante()));
    }

    static Tramo sinSalida(FichajeVigente entrada, Instant referencia) {
        Duration transcurrido = Duration.between(entrada.instante(), referencia);
        if (transcurrido.compareTo(UMBRAL_PENDIENTE) > 0) {
            return new Tramo(entrada, Optional.empty(), EstadoTramo.PENDIENTE_DE_SALIDA, Duration.ZERO);
        }
        return new Tramo(entrada, Optional.empty(), EstadoTramo.EN_CURSO, transcurrido);
    }
}
