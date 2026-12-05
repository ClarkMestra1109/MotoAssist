package co.udea.motoassist.servicios;

import co.udea.motoassist.accesodatos.PlanRepository;
import co.udea.motoassist.accesodatos.SolicitudAsistenciaRepository;
import co.udea.motoassist.accesodatos.SuscripcionRepository;
import co.udea.motoassist.accesodatos.VehiculoRepository;
import co.udea.motoassist.dominio.Plan;
import co.udea.motoassist.dominio.ReglaNegocioException;
import co.udea.motoassist.dominio.Rol;
import co.udea.motoassist.dominio.Suscripcion;
import co.udea.motoassist.dominio.Usuario;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Cobro adicional al cambiar de plan (HU-04): solo se cobra la diferencia al subir, y el plan cambia si el pago se aprueba. */
@ExtendWith(MockitoExtension.class)
class SuscripcionServiceCambioPlanTest {
    @Mock
    private SuscripcionRepository suscripcionRepository;
    @Mock
    private PlanRepository planRepository;
    @Mock
    private VehiculoRepository vehiculoRepository;
    @Mock
    private SolicitudAsistenciaRepository solicitudRepository;
    @Mock
    private PagoService pagoService;
    @InjectMocks
    private SuscripcionService servicio;

    private final Plan basico = new Plan("basic", "Básico", new BigDecimal("19900"), 1, 1, true, false, true, false);
    private final Plan plus = new Plan("plus", "Plus", new BigDecimal("39900"), 2, 3, true, true, true, false);
    private final Plan premium = new Plan("premium", "Premium", new BigDecimal("69900"), 5, null, true, true, true, true);
    private final Usuario usuario = new Usuario("Laura", "laura@correo.com", "hash", null, Rol.CONDUCTOR);

    private Suscripcion suscripcionEn(Plan plan, Plan destino) {
        Suscripcion suscripcion = new Suscripcion(usuario, plan, LocalDate.now());
        when(suscripcionRepository.findByUsuario(usuario)).thenReturn(Optional.of(suscripcion));
        when(planRepository.findByCodigo(destino.getCodigo())).thenReturn(Optional.of(destino));
        return suscripcion;
    }

    private void verificarCobro(Plan desde, Plan hacia, String valorEsperado) {
        Suscripcion suscripcion = suscripcionEn(desde, hacia);
        when(pagoService.procesarCobroAdicional(any(), anyString(), any())).thenReturn(true);

        servicio.cambiarPlan(usuario, hacia.getCodigo());

        verify(pagoService).procesarCobroAdicional(eq(usuario), anyString(),
                argThat(valor -> valor.compareTo(new BigDecimal(valorEsperado)) == 0));
        assertEquals(hacia, suscripcion.getPlan());
    }

    @Test
    void cambiarPlan_basicoAPlus_cobraVeinteMil() {
        verificarCobro(basico, plus, "20000");
    }

    @Test
    void cambiarPlan_basicoAPremium_cobraCincuentaMil() {
        verificarCobro(basico, premium, "50000");
    }

    @Test
    void cambiarPlan_plusAPremium_cobraTreintaMil() {
        verificarCobro(plus, premium, "30000");
    }

    @Test
    void cambiarPlan_aUnPlanInferior_noGeneraCobro() {
        Suscripcion suscripcion = suscripcionEn(premium, plus);

        servicio.cambiarPlan(usuario, plus.getCodigo());

        verify(pagoService, never()).procesarCobroAdicional(any(), anyString(), any());
        assertEquals(plus, suscripcion.getPlan());
    }

    @Test
    void cambiarPlan_pagoRechazado_conservaElPlanAnterior() {
        Suscripcion suscripcion = suscripcionEn(plus, premium);
        when(pagoService.procesarCobroAdicional(any(), anyString(), any())).thenReturn(false);

        assertThrows(ReglaNegocioException.class, () -> servicio.cambiarPlan(usuario, premium.getCodigo()));

        assertEquals(plus, suscripcion.getPlan());
    }
}
