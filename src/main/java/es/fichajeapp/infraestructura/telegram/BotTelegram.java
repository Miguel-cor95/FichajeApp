package es.fichajeapp.infraestructura.telegram;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import es.fichajeapp.aplicacion.ConsultaHorasServicio;
import es.fichajeapp.aplicacion.EstadoCuenta;
import es.fichajeapp.aplicacion.FicharServicio;
import es.fichajeapp.aplicacion.MensajesDuplicados;
import es.fichajeapp.aplicacion.ResultadoFichar;
import es.fichajeapp.aplicacion.ResultadoVinculacion;
import es.fichajeapp.aplicacion.VinculacionServicio;
import es.fichajeapp.dominio.fichaje.EstadoTramo;
import es.fichajeapp.dominio.fichaje.Jornada;
import es.fichajeapp.dominio.fichaje.ResultadoFichaje;
import es.fichajeapp.dominio.fichaje.TipoFichaje;
import es.fichajeapp.dominio.fichaje.Tramo;
import es.fichajeapp.infraestructura.persistencia.VinculacionEntidad;
import es.fichajeapp.infraestructura.telegram.api.Message;
import es.fichajeapp.infraestructura.telegram.api.Teclado;
import es.fichajeapp.infraestructura.telegram.api.Update;

/**
 * Atiende cada mensaje siguiendo el árbol de decisión del plan 7.3 y prepara la respuesta
 * con los textos de los apartados 7.4 a 7.8. No contiene reglas: traduce el mensaje a una
 * llamada a un servicio y su resultado a un texto.
 *
 * <p>Todo lo que se guarda, incluido el mensaje atendido, va en una transacción (D-16). La
 * respuesta se devuelve para enviarla después; si no se puede enviar, lo guardado se queda
 * (plan 2.5). Quien pide los mensajes y envía las respuestas es {@code BucleSondeo} (T-16).
 */
@Component
public class BotTelegram {

    static final String CANAL = VinculacionEntidad.CANAL_TELEGRAM;

    static final String SOLO_PRIVADO = "Solo funciono en chat privado.";
    static final String COMO_VINCULARSE = "Para usar este bot necesitas un código de vinculación. "
            + "Pídeselo a tu responsable y envíamelo aquí, o abre el enlace que te dé.";
    static final String DESVINCULADA = "Esta cuenta ya no está vinculada. Pide un código nuevo a tu responsable.";
    static final String CODIGO_NO_VALIDO = "Ese código no es válido. Pide uno nuevo a tu responsable.";
    static final String DEMASIADOS_INTENTOS = "Demasiados intentos. Vuelve a probar dentro de 15 minutos.";
    static final String PRIVACIDAD = "Para registrar tu jornada, FichajeApp guarda tu nombre, el identificador "
            + "de esta cuenta de Telegram y su nombre visible, y la hora de cada fichaje. No guarda tu "
            + "teléfono ni tu ubicación. Tu empresa es la responsable de estos datos.";
    static final String ERROR_PERMANENTE = "No se ha podido registrar. Vuelve a intentarlo y, si se repite, "
            + "avisa a tu responsable.";
    static final String DE_BAJA = "Estás de baja y no puedes fichar. Si es un error, habla con tu responsable.";
    static final String AYUDA = """
            Puedes usar los botones o escribir:
            /entrada – fichar la entrada
            /salida – fichar la salida
            /hoy – tus horas de hoy
            /semana – tus horas de esta semana
            /historial – tus jornadas de los últimos 30 días
            Si te equivocas al fichar, pide a tu responsable que lo corrija.""";
    static final String NO_ENTENDIDO = "No te he entendido.\n\n" + AYUDA;

    private final InterpreteMensajes interprete;
    private final MensajesDuplicados mensajes;
    private final VinculacionServicio vinculacion;
    private final FicharServicio fichar;
    private final ConsultaHorasServicio consultas;
    private final Clock reloj;

    public BotTelegram(InterpreteMensajes interprete, MensajesDuplicados mensajes,
            VinculacionServicio vinculacion, FicharServicio fichar, ConsultaHorasServicio consultas, Clock reloj) {
        this.interprete = interprete;
        this.mensajes = mensajes;
        this.vinculacion = vinculacion;
        this.fichar = fichar;
        this.consultas = consultas;
        this.reloj = reloj;
    }

    /** Atiende un mensaje y devuelve la respuesta, o nada si ya se había atendido (RN-03). */
    @Transactional
    public Optional<MensajeSaliente> procesar(Update update) {
        String idMensaje = String.valueOf(update.updateId());
        if (mensajes.yaProcesado(CANAL, idMensaje)) {
            return Optional.empty();
        }
        Message mensaje = update.message();
        if (mensaje == null) {
            mensajes.anotar(CANAL, idMensaje);
            return Optional.empty();
        }
        long chat = mensaje.chat().id();
        if (!mensaje.chat().esPrivado() || mensaje.from() == null) {
            mensajes.anotar(CANAL, idMensaje);
            return responder(chat, SOLO_PRIVADO, null);   // RF-02
        }

        String cuenta = String.valueOf(mensaje.from().id());
        Orden orden = interprete.interpretar(mensaje.text());
        return switch (vinculacion.cuenta(CANAL, cuenta)) {
            case EstadoCuenta.Vinculada vinculada -> vinculada(vinculada, orden, mensaje, idMensaje);
            case EstadoCuenta.Desvinculada desvinculada -> sinVincular(orden, mensaje, idMensaje, true);
            case EstadoCuenta.SinVincular sinVincular -> sinVincular(orden, mensaje, idMensaje, false);
        };
    }

    private Optional<MensajeSaliente> sinVincular(Orden orden, Message mensaje, String idMensaje,
            boolean estuvoVinculada) {
        long chat = mensaje.chat().id();
        if (orden instanceof Orden.Vincular(String codigo)) {
            ResultadoVinculacion resultado = vinculacion.vincular(CANAL, String.valueOf(mensaje.from().id()),
                    String.valueOf(chat), mensaje.from().nombreVisible(), codigo, idMensaje);
            return switch (resultado) {
                case ResultadoVinculacion.Duplicado d -> Optional.empty();
                case ResultadoVinculacion.Vinculada v -> responder(chat, "Hola, " + v.nombreEmpleado()
                        + ". Tu cuenta ya está vinculada a " + conPunto(v.nombreEmpresa())
                        + " Usa los botones para fichar la entrada y la salida.\n\n" + PRIVACIDAD,
                        TecladoFichaje.TECLADO);
                case ResultadoVinculacion.CodigoNoValido n -> responder(chat, CODIGO_NO_VALIDO, null);
                case ResultadoVinculacion.Bloqueada b -> responder(chat, DEMASIADOS_INTENTOS, null);
                case ResultadoVinculacion.YaVinculada y -> responder(chat, yaVinculada(y.nombreCompleto()),
                        TecladoFichaje.TECLADO);
            };
        }
        mensajes.anotar(CANAL, idMensaje);
        return estuvoVinculada
                ? responder(chat, DESVINCULADA, TecladoFichaje.QUITAR)
                : responder(chat, COMO_VINCULARSE, null);
    }

    private Optional<MensajeSaliente> vinculada(EstadoCuenta.Vinculada empleado, Orden orden, Message mensaje,
            String idMensaje) {
        long chat = mensaje.chat().id();
        if (orden instanceof Orden.FicharEntrada || orden instanceof Orden.FicharSalida) {
            TipoFichaje tipo = orden instanceof Orden.FicharEntrada ? TipoFichaje.ENTRADA : TipoFichaje.SALIDA;
            ResultadoFichar resultado = fichar.fichar(CANAL, String.valueOf(mensaje.from().id()), tipo,
                    mensaje.instante(), idMensaje);   // la hora es la del mensaje (RN-07)
            return switch (resultado) {
                case ResultadoFichar.Duplicado d -> Optional.empty();
                case ResultadoFichar.SinVinculacion s -> responder(chat, DESVINCULADA, TecladoFichaje.QUITAR);
                case ResultadoFichar.DeBaja b -> responder(chat, DE_BAJA, TecladoFichaje.TECLADO);
                case ResultadoFichar.Decidido decidido -> responder(chat, textoFichaje(decidido),
                        TecladoFichaje.TECLADO);
            };
        }

        mensajes.anotar(CANAL, idMensaje);
        String texto = switch (orden) {
            case Orden.Vincular v -> yaVinculada(empleado.nombreCompleto());   // HU-01.4: no gasta el código
            case Orden.Inicio i -> "Hola, " + empleado.nombre() + ". Usa los botones para fichar la entrada y la salida.";
            case Orden.Hoy h -> textoHoy(consultas.hoy(empleado.empleadoId()));
            case Orden.Semana s -> textoSemana(consultas.semana(empleado.empleadoId()));
            case Orden.Historial h -> textoHistorial(consultas.historial(empleado.empleadoId()));
            case Orden.Ayuda a -> AYUDA;
            case Orden.Desconocida d -> NO_ENTENDIDO;
            case Orden.FicharEntrada f -> throw new IllegalStateException("Ya atendido arriba");
            case Orden.FicharSalida f -> throw new IllegalStateException("Ya atendido arriba");
        };
        return responder(chat, texto, TecladoFichaje.TECLADO);
    }

    /** Respuestas a un intento de fichaje (plan 7.5). */
    private String textoFichaje(ResultadoFichar.Decidido decidido) {
        ZoneId zona = decidido.zonaEmpresa();
        LocalDate hoy = reloj.instant().atZone(zona).toLocalDate();
        ResultadoFichaje resultado = decidido.resultado();
        String hora = Formato.aLas(decidido.instante(), zona, hoy);
        return switch (resultado.motivo()) {
            case ENTRADA_ACEPTADA -> "Entrada registrada " + hora + ".";
            case ENTRADA_CON_TRAMO_PENDIENTE -> {
                var pendiente = resultado.horaInformativa().orElseThrow();
                yield "Entrada registrada " + hora + ". Ojo: el tramo del " + Formato.fecha(pendiente, zona)
                        + " desde las " + Formato.hora(pendiente, zona)
                        + " sigue sin salida. Pide a tu responsable que lo corrija.";
            }
            case DOBLE_ENTRADA -> "Ya tienes una entrada registrada "
                    + Formato.aLas(resultado.horaInformativa().orElseThrow(), zona, hoy)
                    + ". No se ha registrado otra.";
            case SALIDA_ACEPTADA -> {
                Jornada jornada = decidido.jornada().orElseThrow();
                String dia = jornada.fecha().equals(hoy) ? "de hoy" : "del " + Formato.fecha(jornada.fecha());
                yield "Salida registrada " + hora + ". Tramo: "
                        + Formato.duracion(decidido.tramo().orElseThrow().duracion())
                        + ". Total " + dia + ": " + Formato.duracion(jornada.total()) + ".";
            }
            case SALIDA_SIN_ENTRADA -> "No tienes ninguna entrada abierta. " + resultado.horaInformativa()
                    .map(salida -> "Tu última salida fue " + Formato.cuando(salida, zona, hoy) + ".")
                    .orElse("Hoy no tienes fichajes.");
            case SALIDA_CON_TRAMO_PENDIENTE -> {
                var pendiente = resultado.horaInformativa().orElseThrow();
                yield "Tu entrada del " + Formato.fecha(pendiente, zona) + " a las " + Formato.hora(pendiente, zona)
                        + " lleva más de 16 horas abierta. Esa salida la tiene que corregir tu responsable.";
            }
        };
    }

    /** Respuesta de /hoy (plan 7.6). */
    static String textoHoy(ConsultaHorasServicio.Consulta consulta) {
        ZoneId zona = consulta.zonaEmpresa();
        Jornada jornada = consulta.jornadas().getFirst();
        List<String> lineas = new ArrayList<>();
        lineas.add("Hoy, " + Formato.fecha(jornada.fecha()));
        if (jornada.tramos().isEmpty()) {
            lineas.add("Hoy no tienes fichajes.");
            return String.join("\n", lineas);
        }
        for (Tramo tramo : jornada.tramos()) {
            lineas.add(lineaTramo(tramo, jornada.fecha(), zona));
        }
        String total = "Total: " + Formato.duracion(consulta.total());
        if (consulta.totalProvisional()) {
            total += " (provisional, hasta las " + Formato.hora(consulta.referencia(), zona) + ")";
        }
        lineas.add(total);
        return String.join("\n", lineas);
    }

    /** Respuesta de /semana (plan 7.6). */
    static String textoSemana(ConsultaHorasServicio.Consulta consulta) {
        List<Jornada> dias = consulta.jornadas();
        List<String> lineas = new ArrayList<>();
        lineas.add("Semana del " + Formato.fecha(dias.getFirst().fecha()) + " al "
                + Formato.fecha(dias.getLast().fecha()));
        for (Jornada dia : dias) {
            String linea = Formato.fecha(dia.fecha()) + "   ";
            if (dia.tramos().isEmpty()) {
                linea += "—";
            } else {
                linea += Formato.duracion(dia.total());
                if (dia.totalProvisional()) {
                    linea += " (provisional)";
                }
                if (dia.tramos().stream().anyMatch(t -> t.estado() == EstadoTramo.PENDIENTE_DE_SALIDA)) {
                    linea += " (pendiente de salida)";
                }
            }
            lineas.add(linea);
        }
        lineas.add("Total: " + Formato.duracion(consulta.total())
                + (consulta.totalProvisional() ? " (provisional)" : ""));
        return String.join("\n", lineas);
    }

    /**
     * Respuesta de /historial (plan 7.6): el formato de /semana con los últimos 30 días.
     * Solo salen los días con fichajes, para que el mensaje no sea una lista de guiones, y
     * las jornadas con alguna corrección llevan «(corregido)» (HU-08.2).
     */
    static String textoHistorial(ConsultaHorasServicio.Consulta consulta) {
        List<Jornada> dias = consulta.jornadas();
        List<String> lineas = new ArrayList<>();
        lineas.add("Últimos 30 días, del " + Formato.fecha(dias.getFirst().fecha()) + " al "
                + Formato.fecha(dias.getLast().fecha()));
        List<Jornada> conFichajes = dias.stream().filter(d -> !d.tramos().isEmpty()).toList();
        if (conFichajes.isEmpty()) {
            lineas.add("No tienes fichajes en estos días.");
            return String.join("\n", lineas);
        }
        for (Jornada dia : conFichajes) {
            String linea = Formato.fecha(dia.fecha()) + "   " + Formato.duracion(dia.total());
            if (dia.totalProvisional()) {
                linea += " (provisional)";
            }
            if (dia.tramos().stream().anyMatch(t -> t.estado() == EstadoTramo.PENDIENTE_DE_SALIDA)) {
                linea += " (pendiente de salida)";
            }
            if (consulta.corregida(dia)) {
                linea += " (corregido)";
            }
            lineas.add(linea);
        }
        lineas.add("Total: " + Formato.duracion(consulta.total())
                + (consulta.totalProvisional() ? " (provisional)" : ""));
        return String.join("\n", lineas);
    }

    private static String lineaTramo(Tramo tramo, LocalDate dia, ZoneId zona) {
        String entrada = Formato.hora(tramo.entrada().instante(), zona);
        return switch (tramo.estado()) {
            case CERRADO -> {
                var salida = tramo.salida().orElseThrow().instante();
                String otroDia = salida.atZone(zona).toLocalDate().equals(dia)
                        ? "" : " (" + Formato.fecha(salida, zona) + ")";
                yield entrada + " – " + Formato.hora(salida, zona) + otroDia + "   "
                        + Formato.duracion(tramo.duracion());
            }
            case EN_CURSO -> "en curso desde las " + entrada + "   " + Formato.duracion(tramo.duracion());
            case PENDIENTE_DE_SALIDA -> entrada + " – pendiente de salida";
        };
    }

    private static String yaVinculada(String nombreCompleto) {
        return "Esta cuenta ya está vinculada a " + conPunto(nombreCompleto)
                + " Si no eres tú, pide a tu responsable que la desvincule.";
    }

    /** Cierra la frase con un punto, salvo que el nombre ya acabe en uno («Talleres Norte S.L.»). */
    private static String conPunto(String nombre) {
        return nombre.endsWith(".") ? nombre : nombre + ".";
    }

    private static Optional<MensajeSaliente> responder(long chat, String texto, Teclado teclado) {
        return Optional.of(new MensajeSaliente(chat, texto, teclado));
    }
}
