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
import java.util.regex.Pattern;

@Service
@Transactional
public class VehiculoService {
    private static final Pattern PLACA_MOTO = Pattern.compile("^[A-Z]{3}\\d{2}[A-Z]$");

    private final VehiculoRepository vehiculoRepository;
    private final SuscripcionService suscripcionService;
    private final MantenimientoService mantenimientoService;

    public VehiculoService(VehiculoRepository vehiculoRepository, SuscripcionService suscripcionService,
                           MantenimientoService mantenimientoService) {
        this.vehiculoRepository = vehiculoRepository;
        this.suscripcionService = suscripcionService;
        this.mantenimientoService = mantenimientoService;
    }

    /** HU-02. Sin plan vigente el limite es de un vehiculo. */
    public Vehiculo registrar(Usuario usuario, String placa, String marca, String modelo, Integer kilometraje) {
        String placaNormalizada = placa == null ? "" : placa.trim().toUpperCase();
        if (!PLACA_MOTO.matcher(placaNormalizada).matches() || marca == null || marca.isBlank()
                || modelo == null || modelo.isBlank() || kilometraje == null || kilometraje < 0) {
            throw new ReglaNegocioException(400, "Completa todos los campos. Usa una placa válida, por ejemplo ABC12D.");
        }
        if (vehiculoRepository.findByPlaca(placaNormalizada).isPresent()) {
            throw new ReglaNegocioException(409, "No pudimos registrar la placa: ya está asociada a otra cuenta.");
        }
        int registrados = (int) vehiculoRepository.countByUsuario(usuario);
        Optional<Plan> plan = suscripcionService.vigente(usuario).map(Suscripcion::getPlan);
        boolean permitido = plan.map(p -> p.permiteVehiculos(registrados + 1)).orElse(registrados + 1 <= 1);
        if (!permitido) {
            throw new ReglaNegocioException(409, "Alcanzaste el límite de vehículos de tu plan.");
        }
        return vehiculoRepository.save(new Vehiculo(usuario, placaNormalizada, marca.trim(), modelo.trim(), kilometraje));
    }

    public Vehiculo actualizarKilometraje(Usuario usuario, Long idVehiculo, Integer kilometraje) {
        Vehiculo vehiculo = vehiculoRepository.findById(idVehiculo)
                .filter(v -> v.getUsuario().getId().equals(usuario.getId()))
                .orElseThrow(() -> new ReglaNegocioException(404, "No encontramos ese vehículo en tu cuenta."));
        if (kilometraje == null || kilometraje < vehiculo.getKilometrajeActual()) {
            throw new ReglaNegocioException(400, "El kilometraje no puede ser menor al actual.");
        }
        vehiculo.actualizarKilometraje(kilometraje);
        mantenimientoService.generarAlertas(vehiculo);
        return vehiculo;
    }
}
