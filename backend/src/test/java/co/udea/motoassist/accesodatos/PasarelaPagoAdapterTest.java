package co.udea.motoassist.accesodatos;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PasarelaPagoAdapterTest {
    private final PasarelaPagoAdapter pasarela = new PasarelaPagoAdapter();

    @Test
    void realizarPago_tarjetaNormal_seAprueba() {
        assertTrue(pasarela.realizarPago(new BigDecimal("39900"), "PAG-1", "4111 1111 1111 1111"));
    }

    @Test
    void realizarPago_tarjetaQueTerminaEnCeros_seRechaza() {
        assertFalse(pasarela.realizarPago(new BigDecimal("39900"), "PAG-2", "4111 1111 1111 0000"));
    }
}
