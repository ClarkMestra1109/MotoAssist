package co.udea.motoassist.accesodatos;

import co.udea.motoassist.dominio.*;
import java.util.*;

/** Puerto hacia la fuente de informacion vial (pico y placa e incidentes). */
public interface IFuenteVial {
    List<AlertaVial> novedades();
    Optional<ReglaPicoPlaca> reglaDelDia(int diaSemana);
}
