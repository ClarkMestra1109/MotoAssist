package co.udea.motoassist.accesodatos;

import co.udea.motoassist.dominio.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
import java.time.*;

public interface NotificacionRepository extends JpaRepository<NotificacionUsuario, Long> {
    List<NotificacionUsuario> findTop5ByUsuarioOrderByFechaDescIdDesc(Usuario usuario);
}
