package es.fichajeapp.infraestructura.telegram;

import java.time.Duration;
import java.util.Optional;

/**
 * Error al hablar con Telegram. Su mensaje nunca lleva el token (const. XIII): no guarda
 * la excepción original como causa, porque su mensaje incluye la URL con el token.
 */
public class TelegramExcepcion extends RuntimeException {

    private final Integer codigo;
    private final Duration reintentarEn;

    TelegramExcepcion(String mensaje, Integer codigo, Duration reintentarEn) {
        super(mensaje);
        this.codigo = codigo;
        this.reintentarEn = reintentarEn;
    }

    /** Código de error de Telegram (401, 403, 409, 429…). Vacío si fue un fallo de red. */
    public Optional<Integer> codigo() {
        return Optional.ofNullable(codigo);
    }

    /** En un 429, lo que pide Telegram que se espere ({@code retry_after}). */
    public Optional<Duration> reintentarEn() {
        return Optional.ofNullable(reintentarEn);
    }
}
