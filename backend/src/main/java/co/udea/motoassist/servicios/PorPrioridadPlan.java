package co.udea.motoassist.servicios;

import co.udea.motoassist.dominio.*;
import org.springframework.stereotype.Component;
import java.util.*;

/** Para planes con prioridad, prefiere al tecnico cuya especialidad coincide con la falla y luego al mas cercano. */
@Component
public class PorPrioridadPlan implements EstrategiaAsignacion {
    private static final Map<String, String> ESPECIALIDAD_POR_FALLA = Map.of(
            "Pinchazo", "Llantas y pinchazos",
            "Guaya rota", "Guayas y controles",
            "Falta de combustible", "Combustible",
            "Falla mecánica", "Mecánica general");

    private final PorCercania porCercania;

    public PorPrioridadPlan(PorCercania porCercania) { this.porCercania = porCercania; }

    @Override
    public Tecnico seleccionar(SolicitudAsistencia solicitud, List<Tecnico> tecnicos) {
        String especialidad = ESPECIALIDAD_POR_FALLA.get(solicitud.getTipoEmergencia());
        List<Tecnico> especialistas = tecnicos.stream()
                .filter(t -> especialidad != null && t.getEspecialidadesLista().contains(especialidad))
                .toList();
        return porCercania.seleccionar(solicitud, especialistas.isEmpty() ? tecnicos : especialistas);
    }
}
