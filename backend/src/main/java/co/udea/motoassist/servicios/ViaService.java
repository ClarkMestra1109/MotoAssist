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
public class ViaService {
    private final IFuenteVial fuenteVial;
    private final VehiculoRepository vehiculoRepository;
    private final SuscripcionService suscripcionService;
    private final CalculadorPicoPlaca calculador;

    public ViaService(IFuenteVial fuenteVial, VehiculoRepository vehiculoRepository,
                      SuscripcionService suscripcionService, CalculadorPicoPlaca calculador) {
        this.fuenteVial = fuenteVial;
        this.vehiculoRepository = vehiculoRepository;
        this.suscripcionService = suscripcionService;
        this.calculador = calculador;
    }

    /** HU-14: pico y placa de cada vehiculo y novedades viales. Requiere un plan que lo incluya. */
    public VialDto consultar(Usuario usuario) {
        Plan plan = suscripcionService.vigente(usuario).map(Suscripcion::getPlan).orElse(null);
        if (plan == null || !plan.isIncluyeAlertasViales()) {
            throw new ReglaNegocioException(403, "Las alertas de pico y placa no están incluidas en tu cobertura actual.");
        }
        ReglaPicoPlaca regla = fuenteVial.reglaDelDia(LocalDate.now().getDayOfWeek().getValue()).orElse(null);
        List<PicoPlacaDto> pico = vehiculoRepository.findByUsuarioOrderByIdAsc(usuario).stream()
                .map(v -> new PicoPlacaDto(v.getId(), v.getPlaca(), calculador.estaRestringida(v.getPlaca(), regla),
                        regla == null ? "" : regla.getHorario()))
                .toList();
        List<NovedadVialDto> novedades = fuenteVial.novedades().stream()
                .map(a -> new NovedadVialDto(a.getId(), a.getTipo(), a.getDescripcion(), a.getZona(),
                        hace(a.getFechaActualizacion()), a.getTipo().toLowerCase().contains("accidente")))
                .toList();
        return new VialDto(pico, novedades);
    }

    private static String hace(LocalDateTime fecha) {
        long minutos = Math.max(0, Duration.between(fecha, LocalDateTime.now()).toMinutes());
        if (minutos < 60) return "Actualizado hace " + minutos + " min";
        return "Actualizado hace " + (minutos / 60) + " h";
    }
}
