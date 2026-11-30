package es.fichajeapp.aplicacion.puertos;

/**
 * Avisos que la aplicación envía al empleado por su canal de mensajería (plan 2.1). Lo
 * implementa {@code CanalTelegram}; así el caso de uso «corregir» avisa sin saber que
 * existe Telegram (RNF-10). Si el bot está apagado, no hay ninguna implementación.
 */
public interface CanalMensajeria {

    /** RF-18. Si el empleado no tiene una vinculación activa, no se envía nada. */
    void avisarCorreccion(AvisoCorreccion aviso);

    /** RF-20. Igual: sin vinculación activa no se envía nada. */
    void avisarTramoPendiente(AvisoTramoPendiente aviso);
}
