package co.udea.motoassist.accesodatos;

import co.udea.motoassist.dominio.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
import java.time.*;

public interface TallerEspecializadoRepository extends JpaRepository<TallerEspecializado, Long> {

    Optional<TallerEspecializado> findByUsuario(Usuario usuario);
    boolean existsByNit(String nit);
    List<TallerEspecializado> findByHabilitadoTrueOrderByNombreAsc();
}
