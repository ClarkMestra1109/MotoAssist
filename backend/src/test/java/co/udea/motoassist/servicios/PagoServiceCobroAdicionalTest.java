package co.udea.motoassist.servicios;

import co.udea.motoassist.accesodatos.IPasarelaPago;
import co.udea.motoassist.accesodatos.RegistroPagoRepository;
import co.udea.motoassist.dominio.RegistroPago;
import co.udea.motoassist.dominio.Rol;
import co.udea.motoassist.dominio.Usuario;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

/** El cobro adicional no vuelve a pedir la tarjeta: usa el medio de pago de la última compra aprobada. */
@ExtendWith(MockitoExtension.class)
class PagoServiceCobroAdicionalTest {
    @Mock
    private IPasarelaPago pasarela;
    @Mock
    private RegistroPagoRepository registroPagoRepository;
    @InjectMocks
    private PagoService pagoService;

    private final Usuario usuario = new Usuario("Laura", "laura@correo.com", "hash", null, Rol.CONDUCTOR);

    @Test
    void procesarCobroAdicional_usaElMedioDePagoRegistrado() {
        RegistroPago previo = new RegistroPago(usuario, "Suscripción plan Plus", new BigDecimal("39900"), "PAG-1", true, "1111");
        when(registroPagoRepository.findFirstByUsuarioAndAprobadoTrueOrderByIdDesc(usuario)).thenReturn(Optional.of(previo));
        when(pasarela.realizarPago(any(), anyString(), eq("************1111"))).thenReturn(true);

        assertTrue(pagoService.procesarCobroAdicional(usuario, "Cambio de plan", new BigDecimal("20000")));
    }

    @Test
    void procesarCobroAdicional_sinPagoPrevio_usaElMedioSimuladoPorDefecto() {
        when(pasarela.realizarPago(any(), anyString(), eq("************4242"))).thenReturn(true);

        assertTrue(pagoService.procesarCobroAdicional(usuario, "Cambio de plan", new BigDecimal("30000")));
    }

    @Test
    void procesarCobroAdicional_pasarelaRechaza_devuelveFalse() {
        when(pasarela.realizarPago(any(), anyString(), anyString())).thenReturn(false);

        assertFalse(pagoService.procesarCobroAdicional(usuario, "Cambio de plan", new BigDecimal("50000")));
    }
}
