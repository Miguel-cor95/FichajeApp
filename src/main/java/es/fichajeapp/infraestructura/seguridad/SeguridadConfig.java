package es.fichajeapp.infraestructura.seguridad;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationEventPublisher;
import org.springframework.security.authentication.DefaultAuthenticationEventPublisher;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Seguridad del panel (RF-09, RNF-04): todo exige sesión salvo el inicio de sesión y los
 * estilos; CSRF activado; cierre de sesión con POST. La sesión caduca a los 30 minutos sin
 * actividad ({@code server.servlet.session.timeout}).
 */
@Configuration
public class SeguridadConfig {

    @Bean
    SecurityFilterChain seguridad(HttpSecurity http) throws Exception {
        http
                .authorizeHttpRequests(peticiones -> peticiones
                        .requestMatchers("/login", "/css/**", "/error").permitAll()
                        .anyRequest().authenticated())
                .formLogin(login -> login
                        .loginPage("/login")
                        .defaultSuccessUrl("/fichajes", true)
                        .failureUrl("/login?error")
                        .permitAll())
                .logout(salir -> salir
                        .logoutUrl("/logout")
                        .logoutSuccessUrl("/login?salida")
                        .deleteCookies("JSESSIONID"));
        return http.build();
    }

    /** Admite el prefijo {bcrypt} de los datos de demostración (RNF-04). */
    @Bean
    PasswordEncoder codificador() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    /** Publica los aciertos y fallos de inicio de sesión para {@link BloqueoInicioSesion}. */
    @Bean
    AuthenticationEventPublisher publicadorEventos(ApplicationEventPublisher publicador) {
        return new DefaultAuthenticationEventPublisher(publicador);
    }
}
