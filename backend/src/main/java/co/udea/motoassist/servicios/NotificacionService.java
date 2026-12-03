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
public class NotificacionService implements ObservadorSolicitud {
    private final NotificacionFactory fabrica;
    private final UsuarioRepository usuarioRepository;
    private final NotificacionRepository notificacionRepository;

    public NotificacionService(NotificacionFactory fabrica, UsuarioRepository usuarioRepository,
                               NotificacionRepository notificacionRepository) {
        this.fabrica = fabrica;
        this.usuarioRepository = usuarioRepository;
        this.notificacionRepository = notificacionRepository;
    }

    public void enviar(String destino, String mensaje, String tipo) {
        fabrica.crear(tipo).enviar(destino, mensaje);
        usuarioRepository.findByEmail(destino)
                .ifPresent(usuario -> notificacionRepository.save(new NotificacionUsuario(usuario, mensaje)));
    }

    @Override
    public void actualizar(SolicitudAsistencia solicitud) {
        Tecnico tecnico = solicitud.getTecnicoAsignado();
        String conductor = solicitud.getUsuario().getEmail();
        switch (solicitud.getEstado()) {
            case ASIGNADA -> enviar(conductor, "El técnico " + tecnico.getNombre() + " aceptó tu solicitud y va en camino.", "PUSH");
            case FINALIZADA -> enviar(conductor, "El técnico " + tecnico.getNombre() + " finalizó tu asistencia.", "PUSH");
            case CANCELADA -> {
                if (tecnico != null) {
                    enviar(tecnico.getUsuario().getEmail(), "El conductor canceló la solicitud " + solicitud.getId() + ".", "PUSH");
                    enviar(conductor, "Solicitud " + solicitud.getId() + " cancelada. Técnico notificado.", "PUSH");
                }
            }
            default -> { }
        }
    }
}
