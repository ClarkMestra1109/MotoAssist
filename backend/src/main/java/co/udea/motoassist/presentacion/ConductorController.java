package co.udea.motoassist.presentacion;

import co.udea.motoassist.dominio.*;
import co.udea.motoassist.accesodatos.*;
import co.udea.motoassist.servicios.*;
import co.udea.motoassist.presentacion.dto.*;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import java.time.*;
import java.util.*;

@RestController
@RequestMapping("/api/conductor")
public class ConductorController {
    private final ContextoUsuario contexto;
    private final VistaAssembler vista;
    private final VehiculoService vehiculoService;
    private final SuscripcionService suscripcionService;
    private final AsistenciaFacade asistenciaFacade;
    private final SeguimientoService seguimientoService;
    private final MantenimientoService mantenimientoService;
    private final ViaService viaService;
    private final TallerService tallerService;
    private final SolicitudAsistenciaRepository solicitudRepository;

    public ConductorController(ContextoUsuario contexto, VistaAssembler vista, VehiculoService vehiculoService,
                               SuscripcionService suscripcionService, AsistenciaFacade asistenciaFacade,
                               SeguimientoService seguimientoService, MantenimientoService mantenimientoService,
                               ViaService viaService, TallerService tallerService,
                               SolicitudAsistenciaRepository solicitudRepository) {
        this.contexto = contexto;
        this.vista = vista;
        this.vehiculoService = vehiculoService;
        this.suscripcionService = suscripcionService;
        this.asistenciaFacade = asistenciaFacade;
        this.seguimientoService = seguimientoService;
        this.mantenimientoService = mantenimientoService;
        this.viaService = viaService;
        this.tallerService = tallerService;
        this.solicitudRepository = solicitudRepository;
    }

    @GetMapping("/cuenta")
    public CuentaConductorDto cuenta(Authentication auth) { return vista.cuenta(contexto.actual(auth)); }

    // ---- HU-02 vehiculos ----
    @PostMapping("/vehiculos")
    public CuentaConductorDto registrarVehiculo(Authentication auth, @RequestBody VehiculoRequest solicitud) {
        Usuario usuario = contexto.actual(auth);
        vehiculoService.registrar(usuario, solicitud.plate(), solicitud.brand(), solicitud.model(), solicitud.mileage());
        return vista.cuenta(usuario);
    }

    @PutMapping("/vehiculos/{id}/kilometraje")
    public CuentaConductorDto actualizarKilometraje(Authentication auth, @PathVariable Long id,
                                                    @RequestBody KilometrajeRequest solicitud) {
        Usuario usuario = contexto.actual(auth);
        vehiculoService.actualizarKilometraje(usuario, id, solicitud.mileage());
        return vista.cuenta(usuario);
    }

    // ---- HU-03 / HU-04 suscripcion ----
    @PostMapping("/suscripcion")
    public ResultadoSuscripcion contratar(Authentication auth, @RequestBody ContratarPlanRequest solicitud) {
        Usuario usuario = contexto.actual(auth);
        boolean aprobado = suscripcionService.crear(usuario, solicitud.planId(), solicitud.cardNumber());
        return new ResultadoSuscripcion(aprobado ? "success" : "rejected",
                aprobado ? "Suscripción activada." : "El pago fue rechazado. Puedes intentarlo de nuevo.", vista.cuenta(usuario));
    }

    @PutMapping("/suscripcion/plan")
    public CuentaConductorDto cambiarPlan(Authentication auth, @RequestBody CambiarPlanRequest solicitud) {
        Usuario usuario = contexto.actual(auth);
        suscripcionService.cambiarPlan(usuario, solicitud.planId());
        return vista.cuenta(usuario);
    }

    @PostMapping("/suscripcion/cancelar")
    public CuentaConductorDto cancelarSuscripcion(Authentication auth) {
        Usuario usuario = contexto.actual(auth);
        suscripcionService.cancelar(usuario);
        return vista.cuenta(usuario);
    }

    // ---- HU-05 a HU-08 asistencia ----
    @PostMapping("/asistencias")
    public RespuestaSolicitud solicitarAsistencia(Authentication auth, @RequestBody SolicitudRequest solicitud) {
        Usuario usuario = contexto.actual(auth);
        SolicitudAsistencia creada = asistenciaFacade.solicitarAsistencia(usuario, solicitud.vehicleId(), solicitud.type(),
                solicitud.location(), solicitud.latitude(), solicitud.longitude());
        return new RespuestaSolicitud(creada.getId(), vista.cuenta(usuario));
    }

    @GetMapping("/asistencias/{id}")
    public SolicitudDto consultarSolicitud(Authentication auth, @PathVariable Long id) {
        Usuario usuario = contexto.actual(auth);
        SolicitudAsistencia solicitud = solicitudRepository.findById(id)
                .filter(s -> s.getUsuario().getId().equals(usuario.getId()))
                .orElseThrow(() -> new ReglaNegocioException(404, "Solicitud no encontrada."));
        return vista.solicitud(solicitud);
    }

    @GetMapping("/asistencias/{id}/seguimiento")
    public Map<String, String> seguimiento(@PathVariable Long id) {
        return Map.of("mensaje", seguimientoService.consultarUbicacion(id));
    }

    @PostMapping("/asistencias/{id}/cancelar")
    public CuentaConductorDto cancelarAsistencia(Authentication auth, @PathVariable Long id) {
        Usuario usuario = contexto.actual(auth);
        asistenciaFacade.cancelarAsistencia(usuario, id);
        return vista.cuenta(usuario);
    }

    // ---- HU-12 / HU-13 mantenimiento ----
    @PostMapping("/mantenimiento/alertas")
    public CuentaConductorDto crearAlerta(Authentication auth, @RequestBody AlertaMantenimientoRequest solicitud) {
        Usuario usuario = contexto.actual(auth);
        mantenimientoService.crearAlerta(usuario, solicitud.vehicleId(), solicitud.title(), solicitud.triggerKm(),
                fecha(solicitud.triggerDate(), false));
        return vista.cuenta(usuario);
    }

    @PostMapping("/mantenimiento/registros")
    public CuentaConductorDto registrarMantenimiento(Authentication auth, @RequestBody RegistroMantenimientoRequest solicitud) {
        Usuario usuario = contexto.actual(auth);
        mantenimientoService.registrar(usuario, solicitud.vehicleId(), solicitud.title(), fecha(solicitud.date(), true),
                solicitud.mileage());
        return vista.cuenta(usuario);
    }

    // ---- HU-14 informacion vial ----
    @GetMapping("/vial")
    public VialDto vial(Authentication auth) { return viaService.consultar(contexto.actual(auth)); }

    // ---- HU-11 directorio de talleres ----
    @GetMapping("/talleres")
    public List<TallerDto> talleres() { return tallerService.directorio().stream().map(vista::taller).toList(); }

    private static LocalDate fecha(String texto, boolean obligatoria) {
        if (texto == null || texto.isBlank()) {
            if (obligatoria) throw new ReglaNegocioException(400, "Indica la fecha.");
            return null;
        }
        try {
            return LocalDate.parse(texto);
        } catch (java.time.format.DateTimeParseException e) {
            throw new ReglaNegocioException(400, "La fecha no es válida.");
        }
    }
}
