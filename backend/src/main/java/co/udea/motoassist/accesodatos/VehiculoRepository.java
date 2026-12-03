package co.udea.motoassist.accesodatos;

import co.udea.motoassist.dominio.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
import java.time.*;

public interface VehiculoRepository extends JpaRepository<Vehiculo, Long> {

    List<Vehiculo> findByUsuarioOrderByIdAsc(Usuario usuario);
    Optional<Vehiculo> findByPlaca(String placa);
    long countByUsuario(Usuario usuario);
}
