package es.fichajeapp.dominio.correccion;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

import es.fichajeapp.dominio.fichaje.FichajeVigente;
import es.fichajeapp.dominio.fichaje.TipoFichaje;

/**
 * Coherencia de una corrección (RN-10): después de corregir, cada salida es posterior a
 * su entrada, no hay tramos solapados, no hay nada en el futuro y hay como mucho un tramo
 * abierto. El motivo es obligatorio.
 *
 * <p>Los datos que vienen del bot ya pueden tener tramos pendientes de salida seguidos de
 * otra entrada (RN-04). Por eso se rechaza la corrección que <em>añade</em> un problema, no
 * la que deja uno que ya estaba: así se pueden ir arreglando de uno en uno.
 */
public class ValidadorCorreccion {

    public Optional<String> validar(List<FichajeVigente> antes, List<FichajeVigente> despues, String motivo,
            Instant ahora) {
        if (motivo == null || motivo.isBlank()) {
            return Optional.of("Escribe el motivo de la corrección.");
        }
        if (despues.stream().anyMatch(f -> f.instante().isAfter(ahora))) {
            return Optional.of("No se puede poner un fichaje en el futuro.");
        }
        List<String> problemasAntes = problemas(antes);
        List<String> problemasDespues = problemas(despues);
        if (problemasDespues.size() > problemasAntes.size()) {
            List<String> nuevos = new ArrayList<>(problemasDespues);
            problemasAntes.forEach(nuevos::remove);
            return Optional.of(nuevos.isEmpty() ? problemasDespues.getFirst() : nuevos.getFirst());
        }
        return Optional.empty();
    }

    /** Lo que incumple RN-10 en una secuencia de fichajes, recorriéndolos en orden. */
    static List<String> problemas(List<FichajeVigente> fichajes) {
        List<FichajeVigente> ordenados = fichajes.stream()
                .sorted(Comparator.comparing(FichajeVigente::instante).thenComparingLong(FichajeVigente::id))
                .toList();
        List<String> problemas = new ArrayList<>();
        FichajeVigente abierta = null;
        for (FichajeVigente fichaje : ordenados) {
            if (fichaje.tipo() == TipoFichaje.ENTRADA) {
                if (abierta != null) {
                    problemas.add("Quedarían dos tramos abiertos o solapados: falta la salida de una entrada "
                            + "anterior.");
                }
                abierta = fichaje;
            } else if (abierta == null) {
                problemas.add("Quedaría una salida sin su entrada.");
            } else if (!fichaje.instante().isAfter(abierta.instante())) {
                problemas.add("La salida tiene que ser posterior a su entrada.");
                abierta = null;
            } else {
                abierta = null;
            }
        }
        return problemas;
    }
}
