package es.fichajeapp.dominio.fichaje;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import es.fichajeapp.dominio.fichaje.ResultadoFichaje.Motivo;

public class ReglasFichaje {

    public ResultadoFichaje decidir(TipoFichaje tipo, Instant instante, List<FichajeVigente> fichajes) {
        // Si se procesa un mensaje atrasado, se aplican las reglas a su hora de envío (RN-07).
        List<Tramo> tramos = CalculadoraJornadas.calcularTramos(fichajes, instante);
        Optional<Instant> entradaAbierta = ultimaEntrada(tramos, EstadoTramo.EN_CURSO);
        Optional<Instant> entradaPendiente = ultimaEntrada(tramos, EstadoTramo.PENDIENTE_DE_SALIDA);

        if (tipo == TipoFichaje.ENTRADA) {
            if (entradaAbierta.isPresent()) {
                return new ResultadoFichaje(Motivo.DOBLE_ENTRADA, entradaAbierta);
            }
            if (entradaPendiente.isPresent()) {
                return new ResultadoFichaje(Motivo.ENTRADA_CON_TRAMO_PENDIENTE, entradaPendiente);
            }
            return new ResultadoFichaje(Motivo.ENTRADA_ACEPTADA, Optional.empty());
        }

        if (entradaAbierta.isPresent()) {
            return new ResultadoFichaje(Motivo.SALIDA_ACEPTADA, entradaAbierta);
        }
        if (entradaPendiente.isPresent()) {
            return new ResultadoFichaje(Motivo.SALIDA_CON_TRAMO_PENDIENTE, entradaPendiente);
        }
        // Al cargar un intervalo, la última salida puede tener su entrada fuera de ese intervalo.
        Optional<Instant> ultimaSalida = fichajes.stream()
                .filter(fichaje -> fichaje.tipo() == TipoFichaje.SALIDA && !fichaje.instante().isAfter(instante))
                .map(FichajeVigente::instante)
                .max(Instant::compareTo);
        return new ResultadoFichaje(Motivo.SALIDA_SIN_ENTRADA, ultimaSalida);
    }

    private Optional<Instant> ultimaEntrada(List<Tramo> tramos, EstadoTramo estado) {
        for (Tramo tramo : tramos.reversed()) {
            if (tramo.estado() == estado) {
                return Optional.of(tramo.entrada().instante());
            }
        }
        return Optional.empty();
    }
}
