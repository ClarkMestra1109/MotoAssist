package co.udea.motoassist.accesodatos;

import co.udea.motoassist.dominio.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
import java.time.*;

public interface AlertaMantenimientoRepository extends JpaRepository<AlertaMantenimiento, Long> {

    List<AlertaMantenimiento> findByVehiculoUsuarioOrderByIdAsc(Usuario usuario);
    List<AlertaMantenimiento> findByVehiculo(Vehiculo vehiculo);
}
