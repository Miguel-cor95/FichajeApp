package es.fichajeapp.infraestructura.telegram;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

/**
 * Horas en 24 h y en la zona de la empresa, duraciones como «7 h 05 min» y fechas como
 * «lun 23/11» (D-17).
 */
final class Formato {

    private static final String[] DIAS = {"lun", "mar", "mié", "jue", "vie", "sáb", "dom"};
    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm");
    private static final DateTimeFormatter DIA_MES = DateTimeFormatter.ofPattern("dd/MM");

    private Formato() {
    }

    static String hora(Instant instante, ZoneId zona) {
        return HORA.format(instante.atZone(zona));
    }

    static String fecha(LocalDate fecha) {
        return DIAS[fecha.getDayOfWeek().getValue() - 1] + " " + DIA_MES.format(fecha);
    }

    static String fecha(Instant instante, ZoneId zona) {
        return fecha(instante.atZone(zona).toLocalDate());
    }

    static String duracion(Duration duracion) {
        long minutos = duracion.toMinutes();
        return "%d h %02d min".formatted(minutos / 60, minutos % 60);
    }

    /** «a las 08:02», y con la fecha detrás si no es de hoy: «a las 06:00 (mar 24/11)». */
    static String aLas(Instant instante, ZoneId zona, LocalDate hoy) {
        String hora = "a las " + hora(instante, zona);
        return esDe(instante, zona, hoy) ? hora : hora + " (" + fecha(instante, zona) + ")";
    }

    /** «a las 16:10», o «el lun 23/11 a las 16:10» si no es de hoy. */
    static String cuando(Instant instante, ZoneId zona, LocalDate hoy) {
        String hora = "a las " + hora(instante, zona);
        return esDe(instante, zona, hoy) ? hora : "el " + fecha(instante, zona) + " " + hora;
    }

    private static boolean esDe(Instant instante, ZoneId zona, LocalDate dia) {
        return instante.atZone(zona).toLocalDate().equals(dia);
    }
}
