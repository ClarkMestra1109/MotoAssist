package co.udea.motoassist.servicios;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class NotificacionPush implements Notificacion {
    private static final Logger log = LoggerFactory.getLogger(NotificacionPush.class);

    @Override
    public void enviar(String destino, String mensaje) {
        log.info("[PUSH] a {}: {}", destino, mensaje);
    }
}
