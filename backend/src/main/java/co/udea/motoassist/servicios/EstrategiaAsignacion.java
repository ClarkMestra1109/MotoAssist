package co.udea.motoassist.servicios;

import co.udea.motoassist.dominio.*;
import java.util.List;

/** Patron Strategy: distintas formas de elegir al tecnico. */
public interface EstrategiaAsignacion {
    Tecnico seleccionar(SolicitudAsistencia solicitud, List<Tecnico> tecnicos);
}
