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
public class AsignacionService {
    private final GeolocalizacionService geolocalizacion;
    private final PorCercania porCercania;
    private final PorPrioridadPlan porPrioridadPlan;
    private final RechazoSolicitudRepository rechazoRepository;
    private final SuscripcionRepository suscripcionRepository;
    private final double radioMaximoKm;
    private final double incrementoKm;
    private EstrategiaAsignacion estrategia;

    public AsignacionService(GeolocalizacionService geolocalizacion, PorCercania porCercania,
                             PorPrioridadPlan porPrioridadPlan, RechazoSolicitudRepository rechazoRepository,
                             SuscripcionRepository suscripcionRepository,
                             @Value("${app.asignacion.radio-maximo-km}") double radioMaximoKm,
                             @Value("${app.asignacion.incremento-km}") double incrementoKm) {
        this.geolocalizacion = geolocalizacion;
        this.porCercania = porCercania;
        this.porPrioridadPlan = porPrioridadPlan;
        this.rechazoRepository = rechazoRepository;
        this.suscripcionRepository = suscripcionRepository;
        this.radioMaximoKm = radioMaximoKm;
        this.incrementoKm = incrementoKm;
        this.estrategia = porCercania;
    }

    public void cambiarEstrategia(EstrategiaAsignacion nuevaEstrategia) { this.estrategia = nuevaEstrategia; }

    /** Tecnicos disponibles dentro del radio actual que no han rechazado la solicitud. */
    public List<Tecnico> candidatos(SolicitudAsistencia solicitud) {
        return geolocalizacion.buscarCercanos(solicitud.getLatitud(), solicitud.getLongitud(), solicitud.getRadioKm())
                .stream()
                .filter(t -> !rechazoRepository.existsBySolicitudIdAndTecnicoId(solicitud.getId(), t.getId()))
                .toList();
    }

    /** Si hay tecnicos cerca, la solicitud pasa a NOTIFICADA (ellos la ven en su panel). */
    public void notificarCercanos(SolicitudAsistencia solicitud) {
        if (solicitud.getEstado() == CodigoEstado.REGISTRADA && !candidatos(solicitud).isEmpty()) {
            solicitud.cambiarEstado(CodigoEstado.NOTIFICADA);
        }
    }

    /** Elige con la estrategia al mejor candidato y le asigna la solicitud. Devuelve null si no hay candidatos. */
    public Tecnico asignar(SolicitudAsistencia solicitud) {
        List<Tecnico> candidatos = candidatos(solicitud);
        if (candidatos.isEmpty()) return null;
        Tecnico elegido = estrategiaPara(solicitud).seleccionar(solicitud, candidatos);
        confirmar(solicitud, elegido);
        return elegido;
    }

    /** Un tecnico acepta la solicitud desde su panel. */
    public void aceptar(SolicitudAsistencia solicitud, Tecnico tecnico) {
        if (tecnico.getDisponibilidad() != EstadoTecnico.DISPONIBLE) {
            throw new ReglaNegocioException(409, "Activa tu disponibilidad para aceptar solicitudes.");
        }
        confirmar(solicitud, tecnico);
    }

    public void confirmar(SolicitudAsistencia solicitud, Tecnico tecnico) {
        solicitud.asignarTecnico(tecnico, calcularEta(solicitud, tecnico));
        if (!tecnico.isSimulado()) tecnico.cambiarDisponibilidad(EstadoTecnico.EN_SERVICIO);
    }

    /** Amplia el radio de busqueda cuando nadie acepta. Devuelve false si ya esta en el maximo. */
    public boolean ampliarRadio(SolicitudAsistencia solicitud) {
        if (solicitud.getRadioKm() >= radioMaximoKm) return false;
        solicitud.ampliarRadio(Math.min(radioMaximoKm, solicitud.getRadioKm() + incrementoKm));
        notificarCercanos(solicitud);
        return true;
    }

    private EstrategiaAsignacion estrategiaPara(SolicitudAsistencia solicitud) {
        boolean prioridad = suscripcionRepository.findByUsuario(solicitud.getUsuario())
                .map(s -> s.getPlan().isPrioridadTecnico())
                .orElse(false);
        return prioridad ? porPrioridadPlan : estrategia;
    }

    private int calcularEta(SolicitudAsistencia solicitud, Tecnico tecnico) {
        if (tecnico.getLatitud() == null || tecnico.getLongitud() == null) return 6;
        double km = geolocalizacion.distanciaKm(tecnico.getLatitud(), tecnico.getLongitud(),
                solicitud.getLatitud(), solicitud.getLongitud());
        return (int) Math.max(3, Math.min(15, Math.round(km * 3)));
    }
}
