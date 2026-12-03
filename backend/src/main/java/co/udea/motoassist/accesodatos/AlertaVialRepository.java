package co.udea.motoassist.accesodatos;

import co.udea.motoassist.dominio.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
import java.time.*;

public interface AlertaVialRepository extends JpaRepository<AlertaVial, Long> {
    List<AlertaVial> findAllByOrderByFechaActualizacionDesc();
}
