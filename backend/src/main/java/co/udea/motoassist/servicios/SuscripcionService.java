package co.udea.motoassist.servicios;

import co.udea.motoassist.dominio.*;
import co.udea.motoassist.accesodatos.*;
import co.udea.motoassist.presentacion.dto.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Value;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Service
@Transactional
public class SuscripcionService {
    private final SuscripcionRepository suscripcionRepository;
    private final PlanRepository planRepository;
    private final VehiculoRepository vehiculoRepository;
    private final SolicitudAsistenciaRepository solicitudRepository;
    private final PagoService pagoService;

    public SuscripcionService(SuscripcionRepository suscripcionRepository, PlanRepository planRepository,
                              VehiculoRepository vehiculoRepository, SolicitudAsistenciaRepository solicitudRepository,
                              PagoService pagoService) {
        this.suscripcionRepository = suscripcionRepository;
        this.planRepository = planRepository;
        this.vehiculoRepository = vehiculoRepository;
        this.solicitudRepository = solicitudRepository;
        this.pagoService = pagoService;
    }

    /** Suscripcion valida hoy (una cancelada sigue valida hasta fechaFin). Marca como vencida la que ya paso. */
    public Optional<Suscripcion> vigente(Usuario usuario) {
        Optional<Suscripcion> encontrada = suscripcionRepository.findByUsuario(usuario);
        if (encontrada.isEmpty()) return encontrada;
        Suscripcion suscripcion = encontrada.get();
        LocalDate hoy = LocalDate.now();
        if (hoy.isAfter(suscripcion.getFechaFin()) && suscripcion.getEstado() != EstadoSuscripcion.VENCIDA) {
            suscripcion.cambiarEstado(EstadoSuscripcion.VENCIDA);
        }
        return encontrada.filter(s -> s.esValida(hoy));
    }

    public Boolean validar(Suscripcion suscripcion) { return suscripcion.esValida(LocalDate.now()); }

    /** HU-05: exige suscripcion vigente y cupo de asistencias disponible. */
    public Suscripcion validarCupo(Usuario usuario) {
        Suscripcion suscripcion = vigente(usuario).orElseThrow(() ->
                new ReglaNegocioException(403, "Necesitas un plan vigente para solicitar asistencia."));
        long usadas = solicitudRepository.countByUsuarioAndEstadoAndFechaHoraGreaterThanEqual(
                usuario, CodigoEstado.FINALIZADA, suscripcion.getFechaInicio().atStartOfDay());
        if (!suscripcion.getPlan().permiteAsistencias((int) usadas + 1)) {
            throw new ReglaNegocioException(403, "Agotaste las asistencias de tu plan este mes. Cambia de plan para continuar.");
        }
        return suscripcion;
    }

    public long asistenciasUsadas(Usuario usuario, Suscripcion suscripcion) {
        return solicitudRepository.countByUsuarioAndEstadoAndFechaHoraGreaterThanEqual(
                usuario, CodigoEstado.FINALIZADA, suscripcion.getFechaInicio().atStartOfDay());
    }

    /** HU-03: contrata un plan. Devuelve false si la pasarela rechaza el pago (no se activa nada). */
    public boolean crear(Usuario usuario, String codigoPlan, String numeroTarjeta) {
        Plan plan = planRepository.findByCodigo(codigoPlan)
                .orElseThrow(() -> new ReglaNegocioException(404, "El plan seleccionado no existe."));
        Optional<Suscripcion> actual = vigente(usuario);
        if (actual.isPresent() && actual.get().getEstado() == EstadoSuscripcion.ACTIVA) {
            throw new ReglaNegocioException(409, "Ya tienes un plan activo. Usa la opción de cambiar de plan.");
        }
        LocalDate hoy = LocalDate.now();
        Suscripcion candidata = new Suscripcion(usuario, plan, hoy);
        if (!pagoService.procesarPago(candidata, numeroTarjeta)) return false;
        Optional<Suscripcion> existente = suscripcionRepository.findByUsuario(usuario);
        if (existente.isPresent()) existente.get().renovar(plan, hoy);
        else suscripcionRepository.save(candidata);
        return true;
    }

    /**
     * HU-04: el cambio aplica de inmediato. Si el plan nuevo es mas caro se cobra la diferencia entre los precios
     * mensuales (sin prorrateo por dias) y el plan solo cambia si el pago es aprobado. Bajar de plan no cobra nada.
     */
    public void cambiarPlan(Usuario usuario, String codigoPlan) {
        Suscripcion suscripcion = vigente(usuario).orElseThrow(() ->
                new ReglaNegocioException(409, "No tienes una suscripción vigente."));
        Plan nuevo = planRepository.findByCodigo(codigoPlan)
                .orElseThrow(() -> new ReglaNegocioException(404, "El plan seleccionado no existe."));
        if (!nuevo.permiteVehiculos((int) vehiculoRepository.countByUsuario(usuario))) {
            throw new ReglaNegocioException(409, "Tienes más vehículos registrados de los que permite el plan " + nuevo.getNombre() + ".");
        }
        BigDecimal diferencia = nuevo.getPrecioMensual().subtract(suscripcion.getPlan().getPrecioMensual());
        if (diferencia.signum() > 0) {
            String concepto = "Cambio de plan " + suscripcion.getPlan().getNombre() + " a " + nuevo.getNombre();
            if (!pagoService.procesarCobroAdicional(usuario, concepto, diferencia)) {
                throw new ReglaNegocioException(402, "El pago adicional fue rechazado. Tu plan actual se mantiene.");
            }
        }
        suscripcion.cambiarPlan(nuevo);
    }

    /** HU-04: cancela sin nuevos cobros y mantiene el acceso hasta el fin del periodo pagado. */
    public void cancelar(Usuario usuario) {
        Suscripcion suscripcion = vigente(usuario).orElseThrow(() ->
                new ReglaNegocioException(409, "No tienes una suscripción vigente."));
        suscripcion.cancelar();
    }
}
