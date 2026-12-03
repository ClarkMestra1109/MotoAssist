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
public class HistorialService implements ObservadorSolicitud {
    private final MantenimientoRepository mantenimientoRepository;

    public HistorialService(MantenimientoRepository mantenimientoRepository) {
        this.mantenimientoRepository = mantenimientoRepository;
    }

    @Override
    public void actualizar(SolicitudAsistencia solicitud) {
        if (solicitud.getEstado() == CodigoEstado.FINALIZADA) registrar(solicitud);
    }

    public void registrar(SolicitudAsistencia solicitud) {
        Vehiculo vehiculo = solicitud.getVehiculo();
        if (vehiculo == null) return;
        mantenimientoRepository.save(new Mantenimiento(vehiculo,
                "Asistencia por " + solicitud.getTipoEmergencia().toLowerCase(), LocalDate.now(),
                vehiculo.getKilometrajeActual(), solicitud.getUbicacion()));
    }
}
