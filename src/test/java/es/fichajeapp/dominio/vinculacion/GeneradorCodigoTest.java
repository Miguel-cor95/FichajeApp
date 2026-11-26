package es.fichajeapp.dominio.vinculacion;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashSet;
import java.util.Set;

import org.junit.jupiter.api.Test;

/** T-18: forma de los códigos de vinculación (P-08) y su hash (D-09). */
class GeneradorCodigoTest {

    private final GeneradorCodigo generador = new GeneradorCodigo();

    @Test
    void generaOchoCaracteresSinLosQueSeConfunden() {
        Set<String> codigos = new HashSet<>();
        for (int i = 0; i < 1000; i++) {
            String codigo = generador.generar();
            assertThat(codigo).hasSize(8).doesNotContain("0", "O", "1", "I");
            assertThat(GeneradorCodigo.normalizar(codigo)).contains(codigo);
            codigos.add(codigo);
        }
        assertThat(codigos).hasSizeGreaterThan(990);   // 32^8 combinaciones: no se repiten
    }

    @Test
    void seAceptaConEspaciosGuionesYMinusculas() {
        assertThat(GeneradorCodigo.normalizar(" k7m2-qx9p ")).contains("K7M2QX9P");
        assertThat(GeneradorCodigo.normalizar("K7M2 QX9P")).contains("K7M2QX9P");
    }

    @Test
    void unTextoCualquieraNoEsUnCodigo() {
        assertThat(GeneradorCodigo.normalizar("hola")).isEmpty();
        assertThat(GeneradorCodigo.normalizar("K7M2QX9P1")).isEmpty();   // 9 caracteres
        assertThat(GeneradorCodigo.normalizar("K7M2QX0P")).isEmpty();    // lleva un cero
        assertThat(GeneradorCodigo.normalizar(null)).isEmpty();
    }

    @Test
    void elHashEsSha256EnHexadecimal() {
        assertThat(GeneradorCodigo.hash("K7M2QX9P")).hasSize(64).matches("[0-9a-f]+")
                .isEqualTo(GeneradorCodigo.hash("K7M2QX9P"))
                .isNotEqualTo(GeneradorCodigo.hash("K7M2QX9Q"));
    }
}
