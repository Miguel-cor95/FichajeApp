package es.fichajeapp.infraestructura.telegram;

/** Lo que pide un mensaje, una vez interpretado (plan 7.3). */
public sealed interface Orden {

    /** Un código de vinculación, escrito o con {@code /start CODIGO}. Ya normalizado. */
    record Vincular(String codigo) implements Orden {
    }

    /** {@code /start} sin código. */
    record Inicio() implements Orden {
    }

    record FicharEntrada() implements Orden {
    }

    record FicharSalida() implements Orden {
    }

    record Hoy() implements Orden {
    }

    record Semana() implements Orden {
    }

    /** Las jornadas de los últimos 30 días (RF-19). */
    record Historial() implements Orden {
    }

    record Ayuda() implements Orden {
    }

    /** Cualquier otra cosa, también una foto o una pegatina. */
    record Desconocida() implements Orden {
    }
}
