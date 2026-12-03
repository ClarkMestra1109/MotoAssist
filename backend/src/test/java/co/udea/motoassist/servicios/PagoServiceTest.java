package co.udea.motoassist.servicios;

import co.udea.motoassist.accesodatos.IPasarelaPago;
import co.udea.motoassist.accesodatos.RegistroPagoRepository;
import co.udea.motoassist.dominio.Plan;
import co.udea.motoassist.dominio.Suscripcion;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

/** PU-09 y PU-10 de la sección 7.3 del documento: la pasarela se simula con Mockito. */
@ExtendWith(MockitoExtension.class)
class PagoServiceTest {
    @Mock
    private IPasarelaPago pasarela;
    @Mock
    private RegistroPagoRepository registroPagoRepository;
    @InjectMocks
    private PagoService pagoService;

    private final Plan plan = new Plan("plus", "Plus", new BigDecimal("39900"), 2, 3, true, true, true, false);

    @Test
    void procesarPago_pasarelaAprueba_devuelveTrue() {
        when(pasarela.realizarPago(any(), anyString(), any())).thenReturn(true);
        Suscripcion suscripcion = new Suscripcion(null, plan, LocalDate.now());

        assertTrue(pagoService.procesarPago(suscripcion, "4111111111111111"));
    }

    @Test
    void procesarPago_pasarelaRechaza_devuelveFalse() {
        when(pasarela.realizarPago(any(), anyString(), any())).thenReturn(false);
        Suscripcion suscripcion = new Suscripcion(null, plan, LocalDate.now());

        assertFalse(pagoService.procesarPago(suscripcion, "4111111111110000"));
    }
}
