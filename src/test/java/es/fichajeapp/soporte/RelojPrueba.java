package es.fichajeapp.soporte;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

/**
 * Reloj de las pruebas de integración (D-05). Sin fijar, da la hora real; una prueba lo
 * fija para situarse en una medianoche, un cambio de hora o 16 horas después.
 */
@Component
@Primary
public class RelojPrueba extends Clock {

    private volatile Instant fijo;

    public void fijar(Instant instante) {
        this.fijo = instante;
    }

    public void soltar() {
        this.fijo = null;
    }

    @Override
    public Instant instant() {
        Instant instante = fijo;
        return instante != null ? instante : Instant.now();
    }

    @Override
    public ZoneId getZone() {
        return ZoneOffset.UTC;
    }

    @Override
    public Clock withZone(ZoneId zona) {
        throw new UnsupportedOperationException("Las reglas trabajan con instantes en UTC");
    }
}
