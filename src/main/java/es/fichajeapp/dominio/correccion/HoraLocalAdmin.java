package es.fichajeapp.dominio.correccion;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * Convierte la fecha y la hora que escribe el administrador, en la zona de su empresa, en
 * un instante (RN-06). En el cambio de hora de marzo hay una hora que no existe y se
 * rechaza; en el de octubre hay una que existe dos veces y se toma la primera, en horario
 * de verano, avisándolo.
 */
public final class HoraLocalAdmin {

    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm");

    private HoraLocalAdmin() {
    }

    public sealed interface Resultado {
    }

    /** La hora existe una sola vez. */
    public record Valida(Instant instante) implements Resultado {
    }

    /** La hora existe dos veces: se toma la primera y se avisa. */
    public record Repetida(Instant instante, String aviso) implements Resultado {
    }

    /** La hora no existe ese día: se rechaza. */
    public record Inexistente(String motivo) implements Resultado {
    }

    public static Resultado convertir(LocalDate fecha, LocalTime hora, ZoneId zona) {
        LocalDateTime local = LocalDateTime.of(fecha, hora);
        List<ZoneOffset> desfases = zona.getRules().getValidOffsets(local);
        if (desfases.isEmpty()) {
            return new Inexistente("Las " + HORA.format(hora) + " no existen el " + FECHA.format(fecha)
                    + ": ese día se adelantan los relojes una hora.");
        }
        // Con dos desfases, el primero es el de antes del cambio: el horario de verano.
        Instant instante = local.atOffset(desfases.getFirst()).toInstant();
        if (desfases.size() > 1) {
            return new Repetida(instante, "El " + FECHA.format(fecha) + " las " + HORA.format(hora)
                    + " existen dos veces porque se retrasan los relojes; se ha tomado la primera (horario de verano).");
        }
        return new Valida(instante);
    }
}
