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
public class GeolocalizacionService {
    private final IServicioMapas servicioMapas;

    public GeolocalizacionService(IServicioMapas servicioMapas) { this.servicioMapas = servicioMapas; }

    public List<Tecnico> buscarCercanos(double latitud, double longitud, double radioKm) {
        return servicioMapas.obtenerTecnicosCercanos(latitud, longitud, radioKm);
    }

    public String obtenerUbicacion(Tecnico tecnico) {
        double[] punto = servicioMapas.obtenerUbicacion(tecnico.getId());
        return punto[0] + "," + punto[1];
    }

    public double[] geocodificar(String texto) { return servicioMapas.geocodificar(texto); }

    public double distanciaKm(double lat1, double lng1, double lat2, double lng2) {
        return servicioMapas.calcularDistancia(lat1, lng1, lat2, lng2);
    }
}
