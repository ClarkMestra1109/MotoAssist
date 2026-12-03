package co.udea.motoassist.accesodatos;

import co.udea.motoassist.dominio.Tecnico;
import java.util.List;

/** Puerto hacia el servicio de mapas y geolocalizacion. */
public interface IServicioMapas {
    /** Distancia en kilometros entre dos puntos. */
    Double calcularDistancia(double latOrigen, double lngOrigen, double latDestino, double lngDestino);

    /** Convierte un texto (direccion o zona) en coordenadas {latitud, longitud}. */
    double[] geocodificar(String texto);

    /** Tecnicos disponibles dentro del radio indicado. */
    List<Tecnico> obtenerTecnicosCercanos(double latitud, double longitud, double radioKm);

    double[] obtenerUbicacion(Long idTecnico);
}
