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

/** Patron Facade: un unico punto de entrada para el caso de uso "Solicitar asistencia". */
@Service
@Transactional
public class AsistenciaFacade {
    private final SuscripcionService suscripcionService;
    private final AsistenciaService asistenciaService;
    private final AsignacionService asignacionService;

    public AsistenciaFacade(SuscripcionService suscripcionService, AsistenciaService asistenciaService,
                            AsignacionService asignacionService) {
        this.suscripcionService = suscripcionService;
        this.asistenciaService = asistenciaService;
        this.asignacionService = asignacionService;
    }

    public SolicitudAsistencia solicitarAsistencia(Usuario usuario, Long idVehiculo, String tipo, String ubicacion,
                                                   Double latitud, Double longitud) {
        suscripcionService.validarCupo(usuario);
        SolicitudAsistencia solicitud = asistenciaService.solicitar(usuario, idVehiculo, tipo, ubicacion, latitud, longitud);
        asignacionService.notificarCercanos(solicitud);
        asistenciaService.notificarCambio(solicitud);
        return solicitud;
    }

    public void cancelarAsistencia(Usuario usuario, Long idSolicitud) {
        asistenciaService.cancelar(usuario, idSolicitud);
    }
}
