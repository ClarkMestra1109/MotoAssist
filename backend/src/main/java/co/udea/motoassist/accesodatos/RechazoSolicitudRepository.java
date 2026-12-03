package co.udea.motoassist.accesodatos;

import co.udea.motoassist.dominio.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
import java.time.*;

public interface RechazoSolicitudRepository extends JpaRepository<RechazoSolicitud, Long> {
    boolean existsBySolicitudIdAndTecnicoId(Long solicitudId, Long tecnicoId);
}
