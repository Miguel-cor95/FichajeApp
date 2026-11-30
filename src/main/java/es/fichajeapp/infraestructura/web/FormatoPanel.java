package es.fichajeapp.infraestructura.web;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

import org.springframework.stereotype.Component;

/**
 * Formato de horas y fechas en las plantillas (D-17): siempre en la zona de la empresa,
 * horas en 24 h y fechas dd/mm/aaaa. Se usa como {@code ${@fmt.hora(...)}}.
 */
@Component("fmt")
public class FormatoPanel {

    private static final String[] DIAS = {"lun", "mar", "mié", "jue", "vie", "sáb", "dom"};
    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm");
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter DIA_MES = DateTimeFormatter.ofPattern("dd/MM");

    public String hora(Instant instante, ZoneId zona) {
        return instante == null ? "" : HORA.format(instante.atZone(zona));
    }

    public String fecha(Instant instante, ZoneId zona) {
        return instante == null ? "" : FECHA.format(instante.atZone(zona));
    }

    public String fechaHora(Instant instante, ZoneId zona) {
        return instante == null ? "" : fecha(instante, zona) + " a las " + hora(instante, zona);
    }

    /** «lun 23/11». */
    public String dia(LocalDate fecha) {
        return DIAS[fecha.getDayOfWeek().getValue() - 1] + " " + DIA_MES.format(fecha);
    }

    public String dia(Instant instante, ZoneId zona) {
        return dia(instante.atZone(zona).toLocalDate());
    }

    /** «7 h 05 min». */
    public String duracion(Duration duracion) {
        long minutos = duracion.toMinutes();
        return "%d h %02d min".formatted(minutos / 60, minutos % 60);
    }

    /** Código de vinculación con un guion en medio, para leerlo mejor: K7M2-QX9P. */
    public String codigo(String codigo) {
        return codigo.substring(0, 4) + "-" + codigo.substring(4);
    }
}
