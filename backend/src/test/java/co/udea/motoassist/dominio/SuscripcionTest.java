package co.udea.motoassist.dominio;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** PU-04 y PU-05 de la sección 7.3 del documento. */
class SuscripcionTest {
    private final Plan plan = new Plan("prueba", "Prueba", new BigDecimal("10000"), 2, 3, true, true, true, false);

    @Test
    void esValida_suscripcionActivaDentroDelPeriodo_devuelveTrue() {
        Suscripcion suscripcion = new Suscripcion(null, plan, LocalDate.now());
        assertTrue(suscripcion.esValida(LocalDate.now().plusDays(5)));
    }

    @Test
    void esValida_fechaPosteriorAFechaFin_devuelveFalse() {
        Suscripcion suscripcion = new Suscripcion(null, plan, LocalDate.now());
        assertFalse(suscripcion.esValida(LocalDate.now().plusMonths(2)));
    }

    @Test
    void esValida_suscripcionVencida_devuelveFalse() {
        Suscripcion suscripcion = new Suscripcion(null, plan, LocalDate.now());
        suscripcion.cambiarEstado(EstadoSuscripcion.VENCIDA);
        assertFalse(suscripcion.esValida(LocalDate.now()));
    }

    @Test
    void esValida_suscripcionCancelada_conservaElAccesoHastaFechaFin() {
        Suscripcion suscripcion = new Suscripcion(null, plan, LocalDate.now());
        suscripcion.cancelar();
        assertTrue(suscripcion.esValida(LocalDate.now().plusDays(10)));
        assertFalse(suscripcion.esValida(LocalDate.now().plusMonths(2)));
    }
}
