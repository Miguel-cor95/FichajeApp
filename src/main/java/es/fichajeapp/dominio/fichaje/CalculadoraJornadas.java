package es.fichajeapp.dominio.fichaje;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Reconstruye las jornadas de un empleado a partir de sus fichajes vigentes. */
public class CalculadoraJornadas {

    public List<Jornada> calcular(List<FichajeVigente> fichajes, ZoneId zonaEmpresa, Instant referencia) {
        Map<LocalDate, List<Tramo>> porFecha = new LinkedHashMap<>();
        for (Tramo tramo : calcularTramos(fichajes, referencia)) {
            LocalDate fecha = tramo.entrada().instante().atZone(zonaEmpresa).toLocalDate();
            porFecha.computeIfAbsent(fecha, clave -> new ArrayList<>()).add(tramo);
        }
        return porFecha.entrySet().stream()
                .map(dia -> new Jornada(dia.getKey(), dia.getValue()))
                .toList();
    }

    static List<Tramo> calcularTramos(List<FichajeVigente> fichajes, Instant referencia) {
        // Telegram puede entregar dos fichajes del mismo segundo. El id conserva su orden.
        List<FichajeVigente> ordenados = fichajes.stream()
                .filter(fichaje -> !fichaje.instante().isAfter(referencia))
                .sorted(Comparator.comparing(FichajeVigente::instante).thenComparingLong(FichajeVigente::id))
                .toList();

        List<Tramo> tramos = new ArrayList<>();
        FichajeVigente entrada = null;
        for (FichajeVigente fichaje : ordenados) {
            if (fichaje.tipo() == TipoFichaje.ENTRADA) {
                if (entrada != null) {
                    tramos.add(Tramo.sinSalida(entrada, referencia));
                }
                entrada = fichaje;
            } else if (entrada != null) {
                tramos.add(Tramo.cerrado(entrada, fichaje));
                entrada = null;
            }
        }
        if (entrada != null) {
            tramos.add(Tramo.sinSalida(entrada, referencia));
        }
        return tramos;
    }
}
