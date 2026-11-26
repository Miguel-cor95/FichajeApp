package es.fichajeapp.aplicacion;

/** Lo que necesita el canal para responder a un intento de vinculación (plan 7.4). */
public sealed interface ResultadoVinculacion {

    /** El mensaje ya se había atendido: ni se guarda nada ni se responde (RN-03). */
    record Duplicado() implements ResultadoVinculacion {
    }

    /** La cuenta queda vinculada (HU-01.1). */
    record Vinculada(String nombreEmpleado, String nombreEmpresa) implements ResultadoVinculacion {
    }

    /** Código caducado, usado o inexistente: no se dice cuál de los tres (HU-01.2). */
    record CodigoNoValido() implements ResultadoVinculacion {
    }

    /** Demasiados intentos fallidos: no se comprueba el código (HU-01.5, RN-12). */
    record Bloqueada() implements ResultadoVinculacion {
    }

    /** La cuenta ya está vinculada: el código no se gasta (HU-01.4, RN-13). */
    record YaVinculada(String nombreCompleto) implements ResultadoVinculacion {
    }
}
