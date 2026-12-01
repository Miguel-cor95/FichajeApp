package es.fichajeapp.aplicacion;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import es.fichajeapp.dominio.fichaje.Jornada;
import es.fichajeapp.dominio.fichaje.Tramo;

/**
 * Exportación a CSV de los tramos de un rango de fechas (RF-14, HU-06): una fila por tramo
 * con las columnas de P-10. Sale de la misma consulta que el listado del panel, así que
 * los totales coinciden. UTF-8 con BOM y separador «;», para que Excel y LibreOffice en
 * español lo abran bien (RNF-11).
 */
@Service
public class ExportacionServicio {

    static final String BOM = "﻿";
    static final String SEPARADOR = ";";
    static final String FIN_LINEA = "\r\n";
    static final List<String> COLUMNAS = List.of("Empleado", "Fecha", "Entrada", "Salida", "Duración", "Estado",
            "Corregido");

    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm");

    private final ConsultaHorasServicio consultas;

    public ExportacionServicio(ConsultaHorasServicio consultas) {
        this.consultas = consultas;
    }

    /** El CSV en bytes, o vacío si el empleado no es de la empresa (RN-11). */
    @Transactional(readOnly = true)
    public Optional<byte[]> csv(long empresaId, Optional<Long> empleadoId, LocalDate desde, LocalDate hasta) {
        return consultas.listado(empresaId, empleadoId, desde, hasta).map(listado -> {
            StringBuilder csv = new StringBuilder(BOM);
            linea(csv, COLUMNAS);
            for (ListadoFichajes.Bloque bloque : listado.bloques()) {
                for (Jornada jornada : bloque.jornadas()) {
                    for (Tramo tramo : jornada.tramos()) {
                        linea(csv, fila(bloque.nombreCompleto(), jornada.fecha(), tramo, listado.zona(),
                                listado.corregido(tramo)));
                    }
                }
            }
            return csv.toString().getBytes(StandardCharsets.UTF_8);
        });
    }

    private static List<String> fila(String empleado, LocalDate fecha, Tramo tramo, ZoneId zona, boolean corregido) {
        Instant entrada = tramo.entrada().instante();
        String salida = tramo.salida().map(s -> {
            Instant instante = s.instante();
            boolean otroDia = !instante.atZone(zona).toLocalDate().equals(fecha);
            return (otroDia ? FECHA.format(instante.atZone(zona)) + " " : "") + HORA.format(instante.atZone(zona));
        }).orElse("");
        String estado = switch (tramo.estado()) {
            case CERRADO -> "cerrado";
            case EN_CURSO -> "en curso";
            case PENDIENTE_DE_SALIDA -> "pendiente de salida";
        };
        return List.of(empleado, FECHA.format(fecha), HORA.format(entrada.atZone(zona)), salida,
                duracion(tramo.duracion()), estado, corregido ? "sí" : "no");
    }

    /**
     * Horas, minutos y segundos, «8:05:00» (P-10). Con los segundos, la suma de la columna en
     * la hoja de cálculo coincide con el total del panel (CE-05); truncando cada tramo a
     * minutos salía hasta un minuto menos por tramo. Un tramo pendiente de salida no suma
     * (RN-04): «0:00:00».
     */
    static String duracion(Duration duracion) {
        long segundos = duracion.toSeconds();
        return "%d:%02d:%02d".formatted(segundos / 3600, segundos / 60 % 60, segundos % 60);
    }

    private static void linea(StringBuilder csv, List<String> valores) {
        csv.append(String.join(SEPARADOR, valores.stream().map(ExportacionServicio::celda).toList()))
                .append(FIN_LINEA);
    }

    /**
     * Un valor que empieza por {@code = + - @} lleva delante un apóstrofo para que la hoja
     * de cálculo no lo ejecute como fórmula (RN-17). Si lleva separador, comillas o saltos
     * de línea, va entre comillas.
     */
    static String celda(String valor) {
        String seguro = !valor.isEmpty() && "=+-@".indexOf(valor.charAt(0)) >= 0 ? "'" + valor : valor;
        if (seguro.contains(SEPARADOR) || seguro.contains("\"") || seguro.contains("\n") || seguro.contains("\r")) {
            return "\"" + seguro.replace("\"", "\"\"") + "\"";
        }
        return seguro;
    }
}
