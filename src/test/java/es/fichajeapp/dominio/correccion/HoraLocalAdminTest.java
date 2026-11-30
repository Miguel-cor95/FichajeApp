package es.fichajeapp.dominio.correccion;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;

import org.junit.jupiter.api.Test;

/** T-31: horas que escribe el administrador en los cambios de hora (RN-06). */
class HoraLocalAdminTest {

    private static final ZoneId MADRID = ZoneId.of("Europe/Madrid");

    @Test
    void unaHoraNormalSeConvierteEnSuInstante() {
        assertThat(HoraLocalAdmin.convertir(LocalDate.parse("2026-11-23"), LocalTime.parse("17:30"), MADRID))
                .isEqualTo(new HoraLocalAdmin.Valida(Instant.parse("2026-11-23T16:30:00Z")));
    }

    @Test
    void elVeintinueveDeMarzoLasDosYMediaNoExisten() {
        HoraLocalAdmin.Resultado resultado =
                HoraLocalAdmin.convertir(LocalDate.parse("2026-03-29"), LocalTime.parse("02:30"), MADRID);

        assertThat(resultado).isInstanceOfSatisfying(HoraLocalAdmin.Inexistente.class,
                r -> assertThat(r.motivo()).contains("02:30 no existen el 29/03/2026"));
    }

    @Test
    void elVeinticincoDeOctubreLasDosYMediaSeTomaLaPrimeraYSeAvisa() {
        HoraLocalAdmin.Resultado resultado =
                HoraLocalAdmin.convertir(LocalDate.parse("2026-10-25"), LocalTime.parse("02:30"), MADRID);

        assertThat(resultado).isInstanceOfSatisfying(HoraLocalAdmin.Repetida.class, r -> {
            assertThat(r.instante()).isEqualTo(Instant.parse("2026-10-25T00:30:00Z"));   // aún en verano, UTC+2
            assertThat(r.aviso()).contains("se ha tomado la primera");
        });
    }

    @Test
    void enCanariasLaHoraEsLaDeCanarias() { // P-05
        assertThat(HoraLocalAdmin.convertir(LocalDate.parse("2026-11-23"), LocalTime.parse("17:30"),
                ZoneId.of("Atlantic/Canary")))
                .isEqualTo(new HoraLocalAdmin.Valida(Instant.parse("2026-11-23T17:30:00Z")));
    }
}
