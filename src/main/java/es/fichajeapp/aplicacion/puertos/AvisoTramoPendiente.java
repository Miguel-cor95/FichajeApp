package es.fichajeapp.aplicacion.puertos;

import java.time.Instant;
import java.time.ZoneId;

/** Datos del aviso de un tramo que ha pasado a pendiente de salida (RF-20, HU-09.3). */
public record AvisoTramoPendiente(long empleadoId, Instant entrada, ZoneId zona) {
}
