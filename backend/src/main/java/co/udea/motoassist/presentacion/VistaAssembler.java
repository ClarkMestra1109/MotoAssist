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
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.time.format.DateTimeFormatter;

/** Arma las respuestas con la misma forma que usa la interfaz (el prototipo), a partir del dominio. */
@Component
@Transactional
public class VistaAssembler {
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("d 'de' MMMM 'de' yyyy", Locale.forLanguageTag("es-CO"));

    private final SuscripcionService suscripcionService;
    private final MantenimientoService mantenimientoService;
    private final SeguimientoService seguimientoService;
    private final GeolocalizacionService geolocalizacion;
    private final VehiculoRepository vehiculoRepository;
    private final MantenimientoRepository mantenimientoRepository;
    private final AlertaMantenimientoRepository alertaRepository;
    private final SolicitudAsistenciaRepository solicitudRepository;
    private final NotificacionRepository notificacionRepository;
    private final RechazoSolicitudRepository rechazoRepository;
    private final double radioInicialKm;

    public VistaAssembler(SuscripcionService suscripcionService, MantenimientoService mantenimientoService,
                          SeguimientoService seguimientoService, GeolocalizacionService geolocalizacion,
                          VehiculoRepository vehiculoRepository, MantenimientoRepository mantenimientoRepository,
                          AlertaMantenimientoRepository alertaRepository, SolicitudAsistenciaRepository solicitudRepository,
                          NotificacionRepository notificacionRepository, RechazoSolicitudRepository rechazoRepository,
                          @Value("${app.asignacion.radio-inicial-km}") double radioInicialKm) {
        this.suscripcionService = suscripcionService;
        this.mantenimientoService = mantenimientoService;
        this.seguimientoService = seguimientoService;
        this.geolocalizacion = geolocalizacion;
        this.vehiculoRepository = vehiculoRepository;
        this.mantenimientoRepository = mantenimientoRepository;
        this.alertaRepository = alertaRepository;
        this.solicitudRepository = solicitudRepository;
        this.notificacionRepository = notificacionRepository;
        this.rechazoRepository = rechazoRepository;
        this.radioInicialKm = radioInicialKm;
    }

    public CuentaConductorDto cuenta(Usuario usuario) {
        Optional<Suscripcion> vigente = suscripcionService.vigente(usuario);
        List<Vehiculo> vehiculos = vehiculoRepository.findByUsuarioOrderByIdAsc(usuario);
        vehiculos.forEach(mantenimientoService::generarAlertas);

        List<RegistroHistorialDto> historial = mantenimientoRepository.findByVehiculoUsuarioOrderByFechaDescIdDesc(usuario).stream()
                .map(m -> new RegistroHistorialDto(m.getId(), m.getTipoServicio(), m.getVehiculo().descripcion(),
                        m.getLugar() == null ? "" : m.getLugar(), "Finalizado", FECHA.format(m.getFecha())))
                .toList();
        List<AlertaMantenimientoDto> alertas = alertaRepository.findByVehiculoUsuarioOrderByIdAsc(usuario).stream()
                .map(a -> new AlertaMantenimientoDto(a.getId(), a.getVehiculo().getId(), a.getTitulo(), a.getKmDisparo(),
                        a.getFechaDisparo() == null ? null : a.getFechaDisparo().toString()))
                .toList();
        List<String> notificaciones = new ArrayList<>(notificacionRepository.findTop5ByUsuarioOrderByFechaDescIdDesc(usuario).stream()
                .map(NotificacionUsuario::getMensaje).toList());
        Collections.reverse(notificaciones);

        return new CuentaConductorDto(
                usuario.getNombre(), usuario.getEmail(),
                vehiculos.stream().map(v -> new VehiculoDto(v.getId(), v.getPlaca(), v.getMarca(), v.getModelo(), v.getKilometrajeActual())).toList(),
                vigente.map(s -> s.getPlan().getCodigo()).orElse(null),
                vigente.map(s -> s.getEstado() == EstadoSuscripcion.CANCELADA).orElse(false),
                vigente.map(s -> FECHA.format(s.getFechaFin())).orElse(""),
                historial, alertas,
                solicitudRepository.findByUsuarioOrderByFechaHoraAsc(usuario).stream().map(this::solicitud).toList(),
                notificaciones,
                vigente.map(s -> (int) suscripcionService.asistenciasUsadas(usuario, s)).orElse(0));
    }

    public SolicitudDto solicitud(SolicitudAsistencia s) {
        int eta = seguimientoService.etaRestanteMinutos(s);
        boolean asignada = s.getTecnicoAsignado() != null;
        String etapa = asignada ? "assigned" : (s.getRadioKm() > radioInicialKm ? "expanded" : "nearby");
        return new SolicitudDto(s.getId(), s.getTipoEmergencia(), s.getUbicacion(), estadoVisible(s, eta),
                asignada ? s.getTecnicoAsignado().getNombre() : null, s.getFechaHora().toString(), eta,
                s.getEtaInicialMin(), etapa);
    }

    public TecnicoPanelDto panelTecnico(Tecnico tecnico) {
        SolicitudTecnicoDto entrante = null;
        SolicitudTecnicoDto activa = null;

        List<SolicitudAsistencia> enCurso = solicitudRepository.findByTecnicoAsignadoAndEstadoIn(tecnico,
                List.of(CodigoEstado.ASIGNADA, CodigoEstado.EN_CURSO));
        if (!enCurso.isEmpty()) activa = paraTecnico(tecnico, enCurso.get(0));

        if (activa == null && tecnico.getDisponibilidad() == EstadoTecnico.DISPONIBLE
                && tecnico.getLatitud() != null && tecnico.getLongitud() != null) {
            for (SolicitudAsistencia s : solicitudRepository.findByEstadoInOrderByFechaHoraAsc(
                    List.of(CodigoEstado.REGISTRADA, CodigoEstado.NOTIFICADA))) {
                if (rechazoRepository.existsBySolicitudIdAndTecnicoId(s.getId(), tecnico.getId())) continue;
                double km = geolocalizacion.distanciaKm(tecnico.getLatitud(), tecnico.getLongitud(), s.getLatitud(), s.getLongitud());
                if (km <= s.getRadioKm()) {
                    entrante = paraTecnico(tecnico, s);
                    break;
                }
            }
        }
        List<String> notificaciones = new ArrayList<>(notificacionRepository
                .findTop5ByUsuarioOrderByFechaDescIdDesc(tecnico.getUsuario()).stream().map(NotificacionUsuario::getMensaje).toList());
        Collections.reverse(notificaciones);
        return new TecnicoPanelDto(tecnico.getNombre(), tecnico.getUsuario().getEmail(), tecnico.getUsuario().getTelefono(),
                tecnico.getEspecialidadesLista(), tecnico.getZonaCobertura(), tecnico.isHabilitado(),
                tecnico.getDisponibilidad() == EstadoTecnico.DISPONIBLE || tecnico.getDisponibilidad() == EstadoTecnico.EN_SERVICIO,
                entrante, activa, notificaciones);
    }

    public TallerDto taller(TallerEspecializado t) {
        return new TallerDto(t.getNombre(), t.getNit(), t.getUsuario().getEmail(), t.getDireccion(), t.getHorario(), t.getServiciosLista());
    }

    private SolicitudTecnicoDto paraTecnico(Tecnico tecnico, SolicitudAsistencia s) {
        Double km = (tecnico.getLatitud() == null || tecnico.getLongitud() == null) ? null
                : Math.round(geolocalizacion.distanciaKm(tecnico.getLatitud(), tecnico.getLongitud(), s.getLatitud(), s.getLongitud()) * 10) / 10.0;
        int eta = seguimientoService.etaRestanteMinutos(s);
        return new SolicitudTecnicoDto(s.getId(), s.getTipoEmergencia(), s.getUbicacion(), estadoVisible(s, eta),
                s.getUsuario().getNombre(), km, eta);
    }

    private static String estadoVisible(SolicitudAsistencia s, int eta) {
        return switch (s.getEstado()) {
            case REGISTRADA, NOTIFICADA -> "searching";
            case ASIGNADA -> "assigned";
            case EN_CURSO -> eta > 0 ? "en_route" : "arrived";
            case FINALIZADA -> "finished";
            case CANCELADA -> "cancelled";
        };
    }
}
