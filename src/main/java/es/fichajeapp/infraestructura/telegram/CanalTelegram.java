package es.fichajeapp.infraestructura.telegram;

import java.time.Instant;
import java.time.ZoneId;

import es.fichajeapp.aplicacion.puertos.AvisoCorreccion;
import es.fichajeapp.aplicacion.puertos.AvisoTramoPendiente;
import es.fichajeapp.aplicacion.puertos.CanalMensajeria;
import es.fichajeapp.dominio.fichaje.TipoFichaje;
import es.fichajeapp.infraestructura.persistencia.VinculacionRepositorio;

/**
 * Avisos que inicia el bot (plan 7.7). Se envían al chat privado guardado en la
 * vinculación activa; si el empleado no tiene ninguna, no se envía nada. Solo existe con
 * el bot encendido (D-03).
 */
public class CanalTelegram implements CanalMensajeria {

    private final ClienteTelegram cliente;
    private final VinculacionRepositorio vinculaciones;

    public CanalTelegram(ClienteTelegram cliente, VinculacionRepositorio vinculaciones) {
        this.cliente = cliente;
        this.vinculaciones = vinculaciones;
    }

    @Override
    public void avisarCorreccion(AvisoCorreccion aviso) {
        vinculaciones.findByEmpleadoIdAndDesvinculadaEnIsNull(aviso.empleadoId()).ifPresent(vinculacion ->
                cliente.enviarMensaje(Long.parseLong(vinculacion.getChatExterno()), texto(aviso), null));
    }

    @Override
    public void avisarTramoPendiente(AvisoTramoPendiente aviso) {
        vinculaciones.findByEmpleadoIdAndDesvinculadaEnIsNull(aviso.empleadoId()).ifPresent(vinculacion ->
                cliente.enviarMensaje(Long.parseLong(vinculacion.getChatExterno()), texto(aviso), null));
    }

    /** «Tu entrada del lun 23/11 a las 08:05 lleva más de 16 horas sin salida. Pide a tu responsable que la corrija.» */
    static String texto(AvisoTramoPendiente aviso) {
        return "Tu entrada del " + Formato.fecha(aviso.entrada(), aviso.zona()) + " a las "
                + Formato.hora(aviso.entrada(), aviso.zona())
                + " lleva más de 16 horas sin salida. Pide a tu responsable que la corrija.";
    }

    /** Textos del plan 7.7: el valor anterior, el nuevo y el motivo (HU-08.1). */
    static String texto(AvisoCorreccion aviso) {
        ZoneId zona = aviso.zona();
        String fichaje = aviso.fichaje() == TipoFichaje.ENTRADA ? "entrada" : "salida";
        return switch (aviso.correccion()) {
            case ANADIR -> "Tu responsable ha corregido un fichaje: " + fichaje + " del "
                    + Formato.fecha(aviso.nuevo(), zona) + ", antes sin hora, ahora " + Formato.hora(aviso.nuevo(), zona)
                    + ". Motivo: " + aviso.motivo();
            case CAMBIAR_HORA -> "Tu responsable ha corregido un fichaje: " + fichaje + " del "
                    + Formato.fecha(aviso.anterior(), zona) + ", antes " + Formato.hora(aviso.anterior(), zona)
                    + ", ahora " + Formato.hora(aviso.nuevo(), zona) + otroDia(aviso.anterior(), aviso.nuevo(), zona)
                    + ". Motivo: " + aviso.motivo();
            case ANULAR -> "Tu responsable ha anulado un fichaje: " + fichaje + " del "
                    + Formato.fecha(aviso.anterior(), zona) + " a las " + Formato.hora(aviso.anterior(), zona)
                    + ". Ya no cuenta. Motivo: " + aviso.motivo();
        };
    }

    private static String otroDia(Instant anterior, Instant nuevo, ZoneId zona) {
        String dia = Formato.fecha(nuevo, zona);
        return dia.equals(Formato.fecha(anterior, zona)) ? "" : " del " + dia;
    }
}
