package co.udea.motoassist.servicios;

import co.udea.motoassist.dominio.*;
import org.springframework.stereotype.Component;
import java.util.*;

@Component
public class PorCercania implements EstrategiaAsignacion {
    private final GeolocalizacionService geolocalizacion;

    public PorCercania(GeolocalizacionService geolocalizacion) { this.geolocalizacion = geolocalizacion; }

    @Override
    public Tecnico seleccionar(SolicitudAsistencia solicitud, List<Tecnico> tecnicos) {
        return tecnicos.stream()
                .min(Comparator.comparingDouble(t -> geolocalizacion.distanciaKm(
                        t.getLatitud(), t.getLongitud(), solicitud.getLatitud(), solicitud.getLongitud())))
                .orElse(null);
    }
}
