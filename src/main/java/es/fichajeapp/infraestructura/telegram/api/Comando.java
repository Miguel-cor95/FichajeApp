package es.fichajeapp.infraestructura.telegram.api;

/** Comando del menú de Telegram, para {@code setMyCommands} (plan 7.2). */
public record Comando(String command, String description) {
}
