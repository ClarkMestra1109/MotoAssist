package co.udea.motoassist.accesodatos;

import co.udea.motoassist.dominio.*;
import org.springframework.stereotype.Component;
import java.util.*;

/** Fuente vial con datos de ejemplo almacenados (deuda tecnica 6). */
@Component
public class ViasAdapter implements IFuenteVial {
    private final AlertaVialRepository alertaVialRepository;
    private final ReglaPicoPlacaRepository reglaPicoPlacaRepository;

    public ViasAdapter(AlertaVialRepository alertaVialRepository, ReglaPicoPlacaRepository reglaPicoPlacaRepository) {
        this.alertaVialRepository = alertaVialRepository;
        this.reglaPicoPlacaRepository = reglaPicoPlacaRepository;
    }

    @Override
    public List<AlertaVial> novedades() { return alertaVialRepository.findAllByOrderByFechaActualizacionDesc(); }

    @Override
    public Optional<ReglaPicoPlaca> reglaDelDia(int diaSemana) { return reglaPicoPlacaRepository.findByDiaSemana(diaSemana); }
}
