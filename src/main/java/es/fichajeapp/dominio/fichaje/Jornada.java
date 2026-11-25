package es.fichajeapp.dominio.fichaje;

import java.time.Duration;
import java.time.LocalDate;
import java.util.List;

public record Jornada(LocalDate fecha, List<Tramo> tramos) {

    public Jornada {
        tramos = List.copyOf(tramos);
    }

    public Duration total() {
        return tramos.stream().map(Tramo::duracion).reduce(Duration.ZERO, Duration::plus);
    }

    public boolean totalProvisional() {
        return tramos.stream().anyMatch(tramo -> tramo.estado() == EstadoTramo.EN_CURSO);
    }
}
