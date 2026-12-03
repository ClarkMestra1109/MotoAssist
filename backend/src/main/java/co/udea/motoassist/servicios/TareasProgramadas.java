package co.udea.motoassist.servicios;

import co.udea.motoassist.dominio.SolicitudAsistencia;
import co.udea.motoassist.accesodatos.SolicitudAsistenciaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class TareasProgramadas {
    private static final Logger log = LoggerFactory.getLogger(TareasProgramadas.class);

    private final SolicitudAsistenciaRepository solicitudRepository;
    private final ProcesoAsistenciaService proceso;

    public TareasProgramadas(SolicitudAsistenciaRepository solicitudRepository, ProcesoAsistenciaService proceso) {
        this.solicitudRepository = solicitudRepository;
        this.proceso = proceso;
    }

    @Scheduled(fixedDelay = 2000, initialDelay = 5000)
    public void ciclo() {
        for (SolicitudAsistencia solicitud : solicitudRepository.findByEstadoInOrderByFechaHoraAsc(AsistenciaService.ABIERTAS)) {
            try {
                proceso.procesar(solicitud.getId());
            } catch (Exception e) {
                log.debug("Se reintentará la solicitud {}: {}", solicitud.getId(), e.getMessage());
            }
        }
    }
}
