package es.fichajeapp.infraestructura.telegram;

import java.net.http.HttpClient;
import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.web.client.RestClient;

import es.fichajeapp.infraestructura.persistencia.VinculacionRepositorio;

/**
 * El bot solo arranca con {@code fichajeapp.telegram.habilitado=true} (D-03): en las
 * pruebas y en la nube no hace falta el token. Las tareas programadas (el aviso de tramo
 * pendiente, RF-20) solo se activan con el bot: sin él no habría a quién avisar.
 */
@Configuration
@EnableScheduling
@ConditionalOnProperty(name = "fichajeapp.telegram.habilitado", havingValue = "true")
public class TelegramConfig {

    static final String URL_API = "https://api.telegram.org";

    @Bean
    ClienteTelegram clienteTelegram(@Value("${fichajeapp.telegram.token:}") String token,
            @Value("${fichajeapp.telegram.tiempo-lectura}") Duration tiempoLectura) {
        HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
        JdkClientHttpRequestFactory fabrica = new JdkClientHttpRequestFactory(http);
        // Mayor que la espera del long polling, para no confundir una espera normal con un fallo.
        fabrica.setReadTimeout(tiempoLectura);
        return new ClienteTelegram(RestClient.builder().requestFactory(fabrica), URL_API, token);
    }

    /** Avisos al empleado cuando se corrige uno de sus fichajes (RF-18). */
    @Bean
    CanalTelegram canalTelegram(ClienteTelegram cliente, VinculacionRepositorio vinculaciones) {
        return new CanalTelegram(cliente, vinculaciones);
    }

    @Bean
    BucleSondeo bucleSondeo(ClienteTelegram cliente, BotTelegram bot,
            @Value("${fichajeapp.telegram.sondeo}") Duration sondeo) {
        return new BucleSondeo(cliente, bot, sondeo);
    }
}
