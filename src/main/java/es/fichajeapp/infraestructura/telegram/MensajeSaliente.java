package es.fichajeapp.infraestructura.telegram;

import es.fichajeapp.infraestructura.telegram.api.Teclado;

/** Respuesta que hay que enviar, una vez guardado lo que corresponda (plan 2.5, D-16). */
public record MensajeSaliente(long chatId, String texto, Teclado teclado) {
}
