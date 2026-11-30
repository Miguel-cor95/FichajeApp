package es.fichajeapp.infraestructura.telegram;

import java.util.List;

import es.fichajeapp.infraestructura.telegram.api.Comando;
import es.fichajeapp.infraestructura.telegram.api.Teclado;
import es.fichajeapp.infraestructura.telegram.api.Teclado.Boton;

/** Teclado fijo de cuatro botones (D-15) y comandos del menú de Telegram (plan 7.2). */
public final class TecladoFichaje {

    public static final Teclado TECLADO = new Teclado.Fijo(List.of(
            List.of(new Boton("Entrada"), new Boton("Salida")),
            List.of(new Boton("Hoy"), new Boton("Semana"))), true, true);

    public static final Teclado QUITAR = new Teclado.Quitar(true);

    public static final List<Comando> COMANDOS = List.of(
            new Comando("entrada", "Fichar la entrada"),
            new Comando("salida", "Fichar la salida"),
            new Comando("hoy", "Tus horas de hoy"),
            new Comando("semana", "Tus horas de esta semana"),
            new Comando("historial", "Tus jornadas de los últimos 30 días"),
            new Comando("ayuda", "Qué puedo hacer"));

    private TecladoFichaje() {
    }
}
