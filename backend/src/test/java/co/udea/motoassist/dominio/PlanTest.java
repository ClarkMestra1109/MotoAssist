package co.udea.motoassist.dominio;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** PU-01, PU-02 y PU-03 de la sección 7.3 del documento. */
class PlanTest {
    private final Plan plan = new Plan("prueba", "Prueba", new BigDecimal("10000"), 2, 3, true, true, true, false);

    @Test
    void permiteVehiculos_cantidadDentroDelLimite_devuelveTrue() {
        assertTrue(plan.permiteVehiculos(1));
    }

    @Test
    void permiteVehiculos_cantidadSuperaElLimite_devuelveFalse() {
        assertFalse(plan.permiteVehiculos(3));
    }

    @Test
    void permiteAsistencias_evaluaLaCantidadRecibida() {
        assertTrue(plan.permiteAsistencias(2));
        assertFalse(plan.permiteAsistencias(4));
    }

    @Test
    void permiteAsistencias_planIlimitadoSiempreDevuelveTrue() {
        Plan ilimitado = new Plan("premium", "Premium", new BigDecimal("69900"), 5, null, true, true, true, true);
        assertTrue(ilimitado.permiteAsistencias(100));
    }
}
