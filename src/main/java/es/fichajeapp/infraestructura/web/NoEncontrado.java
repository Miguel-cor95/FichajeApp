package es.fichajeapp.infraestructura.web;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/** Un identificador que no existe o es de otra empresa: 404 en los dos casos (D-21, RN-11). */
@ResponseStatus(HttpStatus.NOT_FOUND)
public class NoEncontrado extends RuntimeException {

    public NoEncontrado() {
        super("No encontrado");
    }
}
