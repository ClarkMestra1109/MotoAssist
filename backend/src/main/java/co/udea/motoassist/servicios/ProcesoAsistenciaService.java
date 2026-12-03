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

/** Hace avanzar cada solicitud abierta: amplia el radio, inicia el desplazamiento y atiende el modo demostracion. */
@Service
public class ProcesoAsistenciaService {
    private final SolicitudAsistenciaRepository solicitudRepository;
    private final TecnicoRepository tecnicoRepository;
    private final AsignacionService asignacionService;
    private final AsistenciaService asistenciaService;
    private final SeguimientoService seguimientoService;
    private final boolean demoActivo;
    private final long esperaDemoSegundos;
    private final long segundosAmpliacion;
    private final long segundosHastaEnCurso;

    public ProcesoAsistenciaService(SolicitudAsistenciaRepository solicitudRepository, TecnicoRepository tecnicoRepository,
                                    AsignacionService asignacionService, AsistenciaService asistenciaService,
                                    SeguimientoService seguimientoService,
                                    @Value("${app.demo.tecnico-simulado}") boolean demoActivo,
                                    @Value("${app.demo.segundos-espera-tecnico-simulado}") long esperaDemoSegundos,
                                    @Value("${app.asignacion.segundos-ampliacion}") long segundosAmpliacion,
                                    @Value("${app.asignacion.segundos-hasta-en-curso}") long segundosHastaEnCurso) {
        this.solicitudRepository = solicitudRepository;
        this.tecnicoRepository = tecnicoRepository;
        this.asignacionService = asignacionService;
        this.asistenciaService = asistenciaService;
        this.seguimientoService = seguimientoService;
        this.demoActivo = demoActivo;
        this.esperaDemoSegundos = esperaDemoSegundos;
        this.segundosAmpliacion = segundosAmpliacion;
        this.segundosHastaEnCurso = segundosHastaEnCurso;
    }

    @Transactional
    public void procesar(Long idSolicitud) {
        SolicitudAsistencia solicitud = solicitudRepository.findById(idSolicitud).orElse(null);
        if (solicitud == null || !solicitud.estaAbierta()) return;
        LocalDateTime ahora = LocalDateTime.now();

        switch (solicitud.getEstado()) {
            case REGISTRADA, NOTIFICADA -> {
                if (demoActivo && ahora.isAfter(solicitud.getFechaHora().plusSeconds(esperaDemoSegundos))) {
                    Tecnico simulado = tecnicoRepository.findFirstBySimuladoTrue().orElse(null);
                    if (simulado != null) {
                        asignacionService.confirmar(solicitud, simulado);
                        solicitudRepository.saveAndFlush(solicitud);
                        asistenciaService.notificarCambio(solicitud);
                        return;
                    }
                }
                if (ahora.isAfter(solicitud.getUltimaAmpliacion().plusSeconds(segundosAmpliacion))) {
                    asignacionService.ampliarRadio(solicitud);
                } else {
                    asignacionService.notificarCercanos(solicitud);
                }
            }
            case ASIGNADA -> {
                if (ahora.isAfter(solicitud.getAsignadaEn().plusSeconds(segundosHastaEnCurso))) {
                    solicitud.iniciarDesplazamiento();
                    asistenciaService.notificarCambio(solicitud);
                }
            }
            case EN_CURSO -> {
                if (seguimientoService.etaRestanteMinutos(solicitud) == 0 && solicitud.getLlegadaEn() == null) {
                    solicitud.registrarLlegada();
                }
                Tecnico tecnico = solicitud.getTecnicoAsignado();
                if (tecnico != null && tecnico.isSimulado() && solicitud.getLlegadaEn() != null
                        && ahora.isAfter(solicitud.getLlegadaEn().plusSeconds(3))) {
                    solicitud.finalizar();
                    solicitudRepository.saveAndFlush(solicitud);
                    asistenciaService.notificarCambio(solicitud);
                }
            }
            default -> { }
        }
    }
}
