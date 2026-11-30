package es.fichajeapp.infraestructura.telegram;

import java.util.Locale;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import es.fichajeapp.dominio.vinculacion.GeneradorCodigo;

/**
 * Convierte el texto de un mensaje en una {@link Orden} (plan 7.2 y 7.3). No hay lenguaje
 * natural: comandos, las palabras de los botones y códigos (P-13, P-15).
 */
@Component
public class InterpreteMensajes {

    private final String usuarioBot;

    public InterpreteMensajes(@Value("${fichajeapp.telegram.usuario-bot:}") String usuarioBot) {
        this.usuarioBot = usuarioBot.startsWith("@") ? usuarioBot.substring(1) : usuarioBot;
    }

    public Orden interpretar(String texto) {
        if (texto == null || texto.isBlank()) {
            return new Orden.Desconocida();
        }
        String limpio = texto.strip();
        if (limpio.startsWith("/")) {
            return comando(limpio);
        }
        return switch (limpio.toLowerCase(Locale.ROOT)) {
            case "entrada" -> new Orden.FicharEntrada();
            case "salida" -> new Orden.FicharSalida();
            case "hoy" -> new Orden.Hoy();
            case "semana" -> new Orden.Semana();
            default -> GeneradorCodigo.normalizar(limpio)
                    .<Orden>map(Orden.Vincular::new)
                    .orElse(new Orden.Desconocida());
        };
    }

    private Orden comando(String texto) {
        String[] partes = texto.split("\\s+", 2);
        String nombre = partes[0].substring(1).toLowerCase(Locale.ROOT);
        // Desde el menú, Telegram puede enviar «/entrada@UsuarioBot».
        int arroba = nombre.indexOf('@');
        if (arroba >= 0) {
            String destinatario = nombre.substring(arroba + 1);
            if (!usuarioBot.isBlank() && !destinatario.equalsIgnoreCase(usuarioBot)) {
                return new Orden.Desconocida();
            }
            nombre = nombre.substring(0, arroba);
        }
        String argumento = partes.length > 1 ? partes[1] : "";
        return switch (nombre) {
            case "start" -> GeneradorCodigo.normalizar(argumento)
                    .<Orden>map(Orden.Vincular::new)
                    .orElse(new Orden.Inicio());
            case "entrada" -> new Orden.FicharEntrada();
            case "salida" -> new Orden.FicharSalida();
            case "hoy" -> new Orden.Hoy();
            case "semana" -> new Orden.Semana();
            case "historial" -> new Orden.Historial();
            case "ayuda" -> new Orden.Ayuda();
            default -> new Orden.Desconocida();
        };
    }
}
