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
public class TecnicoService {
    private final TecnicoRepository tecnicoRepository;
    private final UsuarioRepository usuarioRepository;
    private final SolicitudAsistenciaRepository solicitudRepository;
    private final RechazoSolicitudRepository rechazoRepository;
    private final AsignacionService asignacionService;
    private final AsistenciaService asistenciaService;

    public TecnicoService(TecnicoRepository tecnicoRepository, UsuarioRepository usuarioRepository,
                          SolicitudAsistenciaRepository solicitudRepository, RechazoSolicitudRepository rechazoRepository,
                          AsignacionService asignacionService, AsistenciaService asistenciaService) {
        this.tecnicoRepository = tecnicoRepository;
        this.usuarioRepository = usuarioRepository;
        this.solicitudRepository = solicitudRepository;
        this.rechazoRepository = rechazoRepository;
        this.asignacionService = asignacionService;
        this.asistenciaService = asistenciaService;
    }

    public Tecnico obtener(String email) {
        Usuario usuario = usuarioRepository.findByEmail(email)
                .orElseThrow(() -> new ReglaNegocioException(404, "Cuenta no encontrada."));
        return tecnicoRepository.findByUsuario(usuario)
                .orElseThrow(() -> new ReglaNegocioException(404, "No encontramos tu perfil de técnico."));
    }

    /** HU-10: activar o desactivar la disponibilidad. Con un servicio en curso no se puede cambiar. */
    public void cambiarDisponibilidad(String email, boolean disponible) {
        Tecnico tecnico = obtener(email);
        if (tecnico.getDisponibilidad() == EstadoTecnico.EN_SERVICIO) {
            throw new ReglaNegocioException(409, "Tienes una solicitud en curso. Finalízala antes de cambiar tu disponibilidad.");
        }
        tecnico.cambiarDisponibilidad(disponible ? EstadoTecnico.DISPONIBLE : EstadoTecnico.NO_DISPONIBLE);
    }

    /** HU-06 / HU-10: el tecnico acepta. Si otro tecnico gano la carrera, la version optimista lo rechaza con 409. */
    public void aceptar(String email, Long idSolicitud) {
        Tecnico tecnico = obtener(email);
        SolicitudAsistencia solicitud = solicitudRepository.findById(idSolicitud)
                .orElseThrow(() -> new ReglaNegocioException(404, "Solicitud no encontrada."));
        asignacionService.aceptar(solicitud, tecnico);
        solicitudRepository.saveAndFlush(solicitud);
        asistenciaService.notificarCambio(solicitud);
    }

    public void rechazar(String email, Long idSolicitud) {
        Tecnico tecnico = obtener(email);
        if (!rechazoRepository.existsBySolicitudIdAndTecnicoId(idSolicitud, tecnico.getId())) {
            rechazoRepository.save(new RechazoSolicitud(idSolicitud, tecnico.getId()));
        }
    }

    public void finalizar(String email, Long idSolicitud) {
        asistenciaService.finalizar(obtener(email), idSolicitud);
    }
}
