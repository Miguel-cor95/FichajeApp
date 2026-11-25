package es.fichajeapp.dominio.fichaje;

import java.time.Instant;

/** Evento de un empleado con el instante que cuenta para el cálculo de la jornada. */
public record FichajeVigente(long id, TipoFichaje tipo, Instant instante, OrigenFichaje origen) {
}
