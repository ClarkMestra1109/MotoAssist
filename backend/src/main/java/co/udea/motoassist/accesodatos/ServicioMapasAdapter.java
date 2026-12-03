package co.udea.motoassist.accesodatos;

import co.udea.motoassist.dominio.EstadoTecnico;
import co.udea.motoassist.dominio.Tecnico;
import org.springframework.stereotype.Component;
import java.text.Normalizer;
import java.util.*;

/**
 * Mapas simulados (deuda tecnica 5 del documento): la distancia es en linea recta (Haversine) y la
 * geocodificacion usa un diccionario de zonas del Valle de Aburra.
 */
@Component
public class ServicioMapasAdapter implements IServicioMapas {
    private static final double[] MEDELLIN = {6.2442, -75.5812};
    private static final Map<String, double[]> ZONAS = new LinkedHashMap<>();

    static {
        ZONAS.put("poblado", new double[]{6.2088, -75.5648});
        ZONAS.put("laureles", new double[]{6.2476, -75.5913});
        ZONAS.put("estadio", new double[]{6.2564, -75.5903});
        ZONAS.put("belen", new double[]{6.2300, -75.6000});
        ZONAS.put("robledo", new double[]{6.2755, -75.5965});
        ZONAS.put("envigado", new double[]{6.1759, -75.5917});
        ZONAS.put("itagui", new double[]{6.1846, -75.5991});
        ZONAS.put("sabaneta", new double[]{6.1515, -75.6165});
        ZONAS.put("bello", new double[]{6.3373, -75.5579});
        ZONAS.put("centro", MEDELLIN);
        ZONAS.put("medellin", MEDELLIN);
    }

    private final TecnicoRepository tecnicoRepository;

    public ServicioMapasAdapter(TecnicoRepository tecnicoRepository) {
        this.tecnicoRepository = tecnicoRepository;
    }

    @Override
    public Double calcularDistancia(double lat1, double lng1, double lat2, double lng2) {
        double radioTierraKm = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return radioTierraKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    @Override
    public double[] geocodificar(String texto) {
        String normalizado = normalizar(texto);
        // Se usa la primera zona que aparece en el texto, en el orden en que fue escrita.
        int mejorPosicion = Integer.MAX_VALUE;
        double[] mejor = MEDELLIN;
        for (Map.Entry<String, double[]> zona : ZONAS.entrySet()) {
            int posicion = normalizado.indexOf(zona.getKey());
            if (posicion >= 0 && posicion < mejorPosicion) {
                mejorPosicion = posicion;
                mejor = zona.getValue();
            }
        }
        return new double[]{mejor[0], mejor[1]};
    }

    @Override
    public List<Tecnico> obtenerTecnicosCercanos(double latitud, double longitud, double radioKm) {
        List<Tecnico> cercanos = new ArrayList<>();
        for (Tecnico tecnico : tecnicoRepository.findByDisponibilidadAndHabilitadoTrueAndSimuladoFalse(EstadoTecnico.DISPONIBLE)) {
            if (tecnico.getLatitud() == null || tecnico.getLongitud() == null) continue;
            double distancia = calcularDistancia(latitud, longitud, tecnico.getLatitud(), tecnico.getLongitud());
            if (distancia <= radioKm) cercanos.add(tecnico);
        }
        return cercanos;
    }

    @Override
    public double[] obtenerUbicacion(Long idTecnico) {
        return tecnicoRepository.findById(idTecnico)
                .filter(t -> t.getLatitud() != null && t.getLongitud() != null)
                .map(t -> new double[]{t.getLatitud(), t.getLongitud()})
                .orElse(MEDELLIN);
    }

    private static String normalizar(String texto) {
        if (texto == null) return "";
        String sinTildes = Normalizer.normalize(texto, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return sinTildes.toLowerCase(Locale.ROOT);
    }
}
