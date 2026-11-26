package es.fichajeapp.dominio.vinculacion;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Optional;
import java.util.random.RandomGenerator;

/**
 * Códigos de vinculación (RN-12, P-08): 8 caracteres de un alfabeto sin los que se
 * confunden entre sí (0 y O, 1 e I). Se guardan con su hash SHA-256, no en claro (D-09).
 */
public class GeneradorCodigo {

    public static final String ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    public static final int LONGITUD = 8;

    private final RandomGenerator aleatorio;

    public GeneradorCodigo() {
        this(new SecureRandom());
    }

    GeneradorCodigo(RandomGenerator aleatorio) {
        this.aleatorio = aleatorio;
    }

    public String generar() {
        StringBuilder codigo = new StringBuilder(LONGITUD);
        for (int i = 0; i < LONGITUD; i++) {
            codigo.append(ALFABETO.charAt(aleatorio.nextInt(ALFABETO.length())));
        }
        return codigo.toString();
    }

    /**
     * Quita espacios y guiones y lo pasa a mayúsculas. Si el resultado no tiene la forma
     * de un código, no lo es (plan 7.3): así un texto cualquiera no gasta intentos.
     */
    public static Optional<String> normalizar(String texto) {
        if (texto == null) {
            return Optional.empty();
        }
        String limpio = texto.replaceAll("[\\s-]", "").toUpperCase(Locale.ROOT);
        if (limpio.length() != LONGITUD || !limpio.chars().allMatch(c -> ALFABETO.indexOf(c) >= 0)) {
            return Optional.empty();
        }
        return Optional.of(limpio);
    }

    /** Hash SHA-256 en hexadecimal, que es lo que se guarda en la base de datos (D-09). */
    public static String hash(String codigo) {
        try {
            byte[] resumen = MessageDigest.getInstance("SHA-256")
                    .digest(codigo.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(resumen);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("Java siempre trae SHA-256", e);
        }
    }
}
