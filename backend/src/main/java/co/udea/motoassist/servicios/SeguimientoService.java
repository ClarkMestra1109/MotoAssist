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
public class SeguimientoService implements ObservadorSolicitud {
    private final SolicitudAsistenciaRepository solicitudRepository;
    private final long segundosPorMinuto;

    public SeguimientoService(SolicitudAsistenciaRepository solicitudRepository,
                              @Value("${app.demo.segundos-por-minuto-eta}") long segundosPorMinuto) {
        this.solicitudRepository = solicitudRepository;
        this.segundosPorMinuto = Math.max(1, segundosPorMinuto);
    }

    /** El seguimiento se calcula al consultarlo, asi que aqui no hay nada que empujar. */
    @Override
    public void actualizar(SolicitudAsistencia solicitud) { }

    /** Minutos restantes de llegada. En el modo demostracion un minuto equivale a unos pocos segundos. */
    public int etaRestanteMinutos(SolicitudAsistencia solicitud) {
        if (solicitud.getEtaInicialMin() == null) return 0;
        return switch (solicitud.getEstado()) {
            case ASIGNADA -> solicitud.getEtaInicialMin();
            case EN_CURSO -> {
                long transcurridos = Duration.between(solicitud.getEnCursoDesde(), LocalDateTime.now()).toSeconds();
                yield (int) Math.max(0, solicitud.getEtaInicialMin() - transcurridos / segundosPorMinuto);
            }
            default -> 0;
        };
    }

    @Transactional(readOnly = true)
    public String consultarUbicacion(Long idSolicitud) {
        SolicitudAsistencia solicitud = solicitudRepository.findById(idSolicitud)
                .orElseThrow(() -> new ReglaNegocioException(404, "Solicitud no encontrada."));
        if (!solicitud.puedeConsultarSeguimiento()) return "El seguimiento aún no está disponible.";
        return "Técnico a " + etaRestanteMinutos(solicitud) + " min";
    }
}
