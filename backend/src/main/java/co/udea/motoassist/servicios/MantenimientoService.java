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
public class MantenimientoService {
    private final MantenimientoRepository mantenimientoRepository;
    private final AlertaMantenimientoRepository alertaRepository;
    private final VehiculoRepository vehiculoRepository;
    private final SuscripcionService suscripcionService;
    private final NotificacionService notificacionService;
    private final int intervaloKm;
    private final int diasRecordatorio;

    public MantenimientoService(MantenimientoRepository mantenimientoRepository,
                                AlertaMantenimientoRepository alertaRepository, VehiculoRepository vehiculoRepository,
                                SuscripcionService suscripcionService, NotificacionService notificacionService,
                                @Value("${app.mantenimiento.intervalo-km}") int intervaloKm,
                                @Value("${app.mantenimiento.dias-recordatorio}") int diasRecordatorio) {
        this.mantenimientoRepository = mantenimientoRepository;
        this.alertaRepository = alertaRepository;
        this.vehiculoRepository = vehiculoRepository;
        this.suscripcionService = suscripcionService;
        this.notificacionService = notificacionService;
        this.intervaloKm = intervaloKm;
        this.diasRecordatorio = diasRecordatorio;
    }

    /** HU-13: registra un mantenimiento realizado y reprograma la siguiente alerta. */
    public void registrar(Usuario usuario, Long idVehiculo, String titulo, LocalDate fecha, Integer kilometraje) {
        Plan plan = planDe(usuario);
        if (plan == null || !plan.isIncluyeHistorial()) {
            throw new ReglaNegocioException(403, "Tu plan no incluye el historial de servicios. Requiere un plan superior.");
        }
        if (titulo == null || titulo.isBlank() || fecha == null) {
            throw new ReglaNegocioException(400, "Completa el tipo de servicio y la fecha.");
        }
        Vehiculo vehiculo = vehiculoDe(usuario, idVehiculo);
        int km = kilometraje == null ? vehiculo.getKilometrajeActual() : Math.max(0, kilometraje);
        vehiculo.actualizarKilometraje(km);
        mantenimientoRepository.save(new Mantenimiento(vehiculo, titulo.trim(), fecha, km, "Registro manual"));
        reprogramarAlerta(vehiculo, titulo.trim());
        generarAlertas(vehiculo);
    }

    /** HU-12: programa una alerta por kilometraje, por fecha o por ambos. */
    public void crearAlerta(Usuario usuario, Long idVehiculo, String titulo, Integer kmDisparo, LocalDate fechaDisparo) {
        Plan plan = planDe(usuario);
        if (plan == null || !plan.isIncluyeMantenimiento()) {
            throw new ReglaNegocioException(403, "Las alertas de mantenimiento requieren un plan superior.");
        }
        if (titulo == null || titulo.isBlank() || ((kmDisparo == null || kmDisparo <= 0) && fechaDisparo == null)) {
            throw new ReglaNegocioException(400, "Indica el tipo de mantenimiento y un kilometraje o una fecha.");
        }
        Vehiculo vehiculo = vehiculoDe(usuario, idVehiculo);
        alertaRepository.save(new AlertaMantenimiento(vehiculo, titulo.trim(),
                kmDisparo != null && kmDisparo > 0 ? kmDisparo : null, fechaDisparo));
        generarAlertas(vehiculo);
    }

    /** Envia las notificaciones pendientes: kilometraje alcanzado o fecha a menos de N dias. */
    public void generarAlertas(Vehiculo vehiculo) {
        LocalDate limite = LocalDate.now().plusDays(diasRecordatorio);
        for (AlertaMantenimiento alerta : alertaRepository.findByVehiculo(vehiculo)) {
            if (alerta.isNotificada()) continue;
            boolean porKilometraje = alerta.getKmDisparo() != null && vehiculo.getKilometrajeActual() >= alerta.getKmDisparo();
            boolean porFecha = alerta.getFechaDisparo() != null && !alerta.getFechaDisparo().isAfter(limite);
            if (porKilometraje || porFecha) {
                String mensaje = (porKilometraje ? "Mantenimiento pendiente: " : "Recordatorio de mantenimiento: ")
                        + alerta.getTitulo() + " (" + vehiculo.getPlaca() + ").";
                notificacionService.enviar(vehiculo.getUsuario().getEmail(), mensaje, "PUSH");
                alerta.marcarNotificada();
            }
        }
    }

    private void reprogramarAlerta(Vehiculo vehiculo, String titulo) {
        int proximoKm = vehiculo.getKilometrajeActual() + intervaloKm;
        Optional<AlertaMantenimiento> existente = alertaRepository.findByVehiculo(vehiculo).stream()
                .filter(a -> a.getTitulo().equalsIgnoreCase(titulo)
                        || (a.getTitulo().toLowerCase().contains("aceite") && titulo.toLowerCase().contains("aceite")))
                .findFirst();
        if (existente.isPresent()) {
            existente.get().reprogramarPorKilometraje(proximoKm);
        } else if (titulo.toLowerCase().contains("aceite")) {
            alertaRepository.save(new AlertaMantenimiento(vehiculo, "Cambio de aceite", proximoKm, null));
        }
    }

    private Plan planDe(Usuario usuario) {
        return suscripcionService.vigente(usuario).map(Suscripcion::getPlan).orElse(null);
    }

    private Vehiculo vehiculoDe(Usuario usuario, Long idVehiculo) {
        return vehiculoRepository.findById(idVehiculo == null ? -1L : idVehiculo)
                .filter(v -> v.getUsuario().getId().equals(usuario.getId()))
                .orElseThrow(() -> new ReglaNegocioException(404, "No encontramos ese vehículo en tu cuenta."));
    }
}
