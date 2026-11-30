package es.fichajeapp.aplicacion.puertos;

import java.time.Instant;
import java.time.ZoneId;

import es.fichajeapp.dominio.correccion.TipoCorreccion;
import es.fichajeapp.dominio.fichaje.TipoFichaje;

/**
 * Datos del aviso de una corrección (RF-18, HU-08.1): el valor anterior, el nuevo y el
 * motivo. {@code anterior} es nulo al añadir un fichaje y {@code nuevo} al anularlo.
 */
public record AvisoCorreccion(long empleadoId, TipoFichaje fichaje, TipoCorreccion correccion,
        Instant anterior, Instant nuevo, String motivo, ZoneId zona) {
}
