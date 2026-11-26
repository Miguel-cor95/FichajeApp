package es.fichajeapp.infraestructura.telegram;

import java.net.ConnectException;
import java.sql.SQLRecoverableException;
import java.sql.SQLTransientException;
import java.time.Duration;
import java.util.List;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.SmartLifecycle;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.RecoverableDataAccessException;
import org.springframework.dao.TransientDataAccessException;
import org.springframework.transaction.CannotCreateTransactionException;

import es.fichajeapp.infraestructura.telegram.api.Update;

/**
 * Hilo que pide los mensajes a Telegram con long polling, los atiende de uno en uno y en
 * orden, y envía las respuestas (plan 2.5). Solo existe con
 * {@code fichajeapp.telegram.habilitado=true} (D-03).
 *
 * <p>El {@code offset} solo avanza cuando un mensaje se ha guardado: la siguiente llamada
 * a {@code getUpdates} es la que le dice a Telegram que ya puede olvidarlo. Si la
 * aplicación se cae antes, Telegram lo vuelve a entregar y {@code mensaje_procesado}
 * descarta lo que ya estaba guardado (RN-03).
 */
public class BucleSondeo implements SmartLifecycle {

    private static final Logger log = LoggerFactory.getLogger(BucleSondeo.class);

    static final int INTENTOS_ENVIO = 3;
    static final Duration ESPERA_ENVIO = Duration.ofSeconds(2);
    static final Duration ESPERA_CONFLICTO = Duration.ofSeconds(30);
    static final Duration ESPERA_MINIMA = Duration.ofSeconds(1);
    static final Duration ESPERA_MAXIMA = Duration.ofSeconds(30);

    private final ClienteTelegram cliente;
    private final BotTelegram bot;
    private final Duration sondeo;
    private final Esperador esperador;

    private volatile boolean enMarcha;
    private Thread hilo;
    private long offset;
    private Duration esperaSiguiente = ESPERA_MINIMA;

    public BucleSondeo(ClienteTelegram cliente, BotTelegram bot, Duration sondeo) {
        this(cliente, bot, sondeo, Esperador.real());
    }

    BucleSondeo(ClienteTelegram cliente, BotTelegram bot, Duration sondeo, Esperador esperador) {
        this.cliente = cliente;
        this.bot = bot;
        this.sondeo = sondeo;
        this.esperador = esperador;
    }

    @Override
    public void start() {
        registrarComandos();
        enMarcha = true;
        hilo = Thread.ofPlatform().name("bot-telegram").daemon().start(() -> {
            log.info("Bot de Telegram en marcha");
            while (enMarcha && vuelta()) {
                // Cada vuelta espera en Telegram hasta que llega algo o pasa el tiempo de sondeo.
            }
            enMarcha = false;
            log.info("Bot de Telegram parado");
        });
    }

    @Override
    public void stop() {
        enMarcha = false;
        if (hilo != null) {
            hilo.interrupt();
        }
    }

    @Override
    public boolean isRunning() {
        return enMarcha;
    }

    /** Los comandos del menú (plan 7.2). Si falla, el bot funciona igual: se anota y sigue. */
    void registrarComandos() {
        try {
            cliente.registrarComandos(TecladoFichaje.COMANDOS);
        } catch (TelegramExcepcion e) {
            log.warn("No se han podido registrar los comandos del menú: {}", e.getMessage());
        }
    }

    /**
     * Una vuelta: pide los mensajes y los atiende. Devuelve {@code false} si el bot tiene que
     * pararse (token incorrecto).
     */
    boolean vuelta() {
        List<Update> actualizaciones;
        try {
            actualizaciones = cliente.getUpdates(offset, sondeo);
        } catch (TelegramExcepcion e) {
            return trasErrorAlPedir(e);
        }
        for (Update actualizacion : actualizaciones) {
            if (!atender(actualizacion)) {
                break;   // error pasajero: se vuelve a pedir desde este mismo mensaje
            }
        }
        return true;
    }

    private boolean trasErrorAlPedir(TelegramExcepcion e) {
        int codigo = e.codigo().orElse(0);
        if (codigo == 401) {
            log.error("Telegram no acepta el token del bot (401). Revisa TELEGRAM_BOT_TOKEN en el .env. "
                    + "El bot se para; el panel sigue funcionando.");
            return false;
        }
        if (codigo == 409) {
            log.warn("Otra copia del bot está pidiendo los mensajes (409). Se reintenta en 30 s.");
            esperador.esperar(ESPERA_CONFLICTO);
        } else if (e.reintentarEn().isPresent()) {
            esperador.esperar(e.reintentarEn().get());
        } else {
            log.warn("No se ha podido hablar con Telegram: {}", e.getMessage());
            esperarCadaVezMas();
        }
        return true;
    }

    /** Devuelve {@code false} si hay que dejar este mensaje para la siguiente vuelta. */
    boolean atender(Update actualizacion) {
        Optional<MensajeSaliente> respuesta;
        try {
            respuesta = bot.procesar(actualizacion);
        } catch (RuntimeException e) {
            if (esPasajero(e)) {
                // MySQL parado, conexión perdida, bloqueo...: no se avanza y el mensaje espera en Telegram.
                log.warn("Error pasajero al atender el mensaje {}: {}. Se reintenta.",
                        actualizacion.updateId(), e.getClass().getSimpleName());
                esperarCadaVezMas();
                return false;
            }
            // Reintentar no serviría. Se ha deshecho todo, así que la respuesta es veraz.
            log.error("Error al atender el mensaje {}. No se ha guardado nada.", actualizacion.updateId(), e);
            respuesta = Optional.ofNullable(actualizacion.message())
                    .map(m -> new MensajeSaliente(m.chat().id(), BotTelegram.ERROR_PERMANENTE, null));
        }
        offset = actualizacion.updateId() + 1;
        esperaSiguiente = ESPERA_MINIMA;
        respuesta.ifPresent(mensaje -> enviar(actualizacion.updateId(), mensaje));
        return true;
    }

    /** Lo guardado se queda aunque no se pueda responder (excepción de RN-08). */
    private void enviar(long updateId, MensajeSaliente mensaje) {
        for (int intento = 1; intento <= INTENTOS_ENVIO; intento++) {
            try {
                cliente.enviarMensaje(mensaje.chatId(), mensaje.texto(), mensaje.teclado());
                return;
            } catch (TelegramExcepcion e) {
                if (intento == INTENTOS_ENVIO) {
                    log.warn("No se ha podido responder al mensaje {} tras {} intentos: {}",
                            updateId, INTENTOS_ENVIO, e.getMessage());
                    return;
                }
                esperador.esperar(e.reintentarEn().orElse(ESPERA_ENVIO));
            }
        }
    }

    private void esperarCadaVezMas() {
        esperador.esperar(esperaSiguiente);
        Duration doble = esperaSiguiente.multipliedBy(2);
        esperaSiguiente = doble.compareTo(ESPERA_MAXIMA) > 0 ? ESPERA_MAXIMA : doble;
    }

    static boolean esPasajero(Throwable error) {
        for (Throwable t = error; t != null; t = t.getCause()) {
            if (t instanceof TransientDataAccessException || t instanceof RecoverableDataAccessException
                    || t instanceof DataAccessResourceFailureException
                    || t instanceof CannotCreateTransactionException
                    || t instanceof SQLTransientException || t instanceof SQLRecoverableException
                    || t instanceof ConnectException) {
                return true;
            }
        }
        return false;
    }

    long offset() {
        return offset;
    }
}
