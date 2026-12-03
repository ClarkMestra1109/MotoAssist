package co.udea.motoassist.servicios;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class NotificacionEmail implements Notificacion {
    private static final Logger log = LoggerFactory.getLogger(NotificacionEmail.class);

    @Override
    public void enviar(String destino, String mensaje) {
        log.info("[EMAIL] a {}: {}", destino, mensaje);
    }
}
