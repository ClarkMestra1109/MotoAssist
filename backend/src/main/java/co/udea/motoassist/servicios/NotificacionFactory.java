package co.udea.motoassist.servicios;

import org.springframework.stereotype.Component;

@Component
public class NotificacionFactory {
    public Notificacion crear(String tipo) {
        return switch (tipo == null ? "" : tipo.toUpperCase()) {
            case "EMAIL" -> new NotificacionEmail();
            case "PUSH" -> new NotificacionPush();
            default -> throw new IllegalArgumentException("Tipo de notificación no soportado: " + tipo);
        };
    }
}
