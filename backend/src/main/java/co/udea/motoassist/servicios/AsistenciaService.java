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
public class AsistenciaService {
    public static final List<CodigoEstado> ABIERTAS =
            List.of(CodigoEstado.REGISTRADA, CodigoEstado.NOTIFICADA, CodigoEstado.ASIGNADA, CodigoEstado.EN_CURSO);

    private static final Set<String> TIPOS_VALIDOS =
            Set.of("Pinchazo", "Guaya rota", "Falta de combustible", "Falla mecánica");

    private final SolicitudAsistenciaRepository solicitudRepository;
    private final VehiculoRepository vehiculoRepository;
    private final GeolocalizacionService geolocalizacion;
    private final List<ObservadorSolicitud> observadores;
    private final double radioInicialKm;

    public AsistenciaService(SolicitudAsistenciaRepository solicitudRepository, VehiculoRepository vehiculoRepository,
                             GeolocalizacionService geolocalizacion, List<ObservadorSolicitud> observadores,
                             @Value("${app.asignacion.radio-inicial-km}") double radioInicialKm) {
        this.solicitudRepository = solicitudRepository;
        this.vehiculoRepository = vehiculoRepository;
        this.geolocalizacion = geolocalizacion;
        this.observadores = new ArrayList<>(observadores);
        this.radioInicialKm = radioInicialKm;
    }

    public SolicitudAsistencia solicitar(Usuario usuario, Long idVehiculo, String tipo, String ubicacion,
                                         Double latitud, Double longitud) {
        if (tipo == null || !TIPOS_VALIDOS.contains(tipo)) {
            throw new ReglaNegocioException(400, "Selecciona el tipo de falla.");
        }
        if (ubicacion == null || ubicacion.isBlank()) {
            throw new ReglaNegocioException(400, "Activa tu ubicación o ingrésala manualmente.");
        }
        if (solicitudRepository.existsByUsuarioAndEstadoIn(usuario, ABIERTAS)) {
            throw new ReglaNegocioException(409, "Ya tienes una solicitud de asistencia en curso.");
        }
        List<Vehiculo> vehiculos = vehiculoRepository.findByUsuarioOrderByIdAsc(usuario);
        if (vehiculos.isEmpty()) {
            throw new ReglaNegocioException(409, "Registra una moto para solicitar asistencia.");
        }
        Vehiculo vehiculo = vehiculos.get(0);
        if (idVehiculo != null) {
            vehiculo = vehiculos.stream().filter(v -> v.getId().equals(idVehiculo)).findFirst().orElse(vehiculo);
        }
        double[] punto = (latitud != null && longitud != null)
                ? new double[]{latitud, longitud} : geolocalizacion.geocodificar(ubicacion);
        usuario.actualizarUbicacion(ubicacion.trim());
        return solicitudRepository.save(new SolicitudAsistencia(usuario, vehiculo, tipo, ubicacion.trim(),
                punto[0], punto[1], radioInicialKm));
    }

    /** HU-08. Si ya habia tecnico asignado, queda libre y se le notifica. */
    public void cancelar(Usuario usuario, Long idSolicitud) {
        SolicitudAsistencia solicitud = solicitudRepository.findById(idSolicitud)
                .filter(s -> s.getUsuario().getId().equals(usuario.getId()))
                .orElseThrow(() -> new ReglaNegocioException(404, "Solicitud no encontrada."));
        solicitud.cancelar();
        Tecnico tecnico = solicitud.getTecnicoAsignado();
        if (tecnico != null && !tecnico.isSimulado()) tecnico.cambiarDisponibilidad(EstadoTecnico.DISPONIBLE);
        solicitudRepository.saveAndFlush(solicitud);
        notificarCambio(solicitud);
    }

    /** HU-07: el tecnico asignado marca el servicio como finalizado. */
    public void finalizar(Tecnico tecnico, Long idSolicitud) {
        SolicitudAsistencia solicitud = solicitudRepository.findById(idSolicitud)
                .filter(s -> s.getTecnicoAsignado() != null && s.getTecnicoAsignado().getId().equals(tecnico.getId()))
                .orElseThrow(() -> new ReglaNegocioException(404, "Solicitud no encontrada."));
        solicitud.finalizar();
        if (!tecnico.isSimulado()) tecnico.cambiarDisponibilidad(EstadoTecnico.DISPONIBLE);
        solicitudRepository.saveAndFlush(solicitud);
        notificarCambio(solicitud);
    }

    public void suscribir(ObservadorSolicitud observador) { observadores.add(observador); }

    public void notificarCambio(SolicitudAsistencia solicitud) {
        for (ObservadorSolicitud observador : observadores) observador.actualizar(solicitud);
    }
}
