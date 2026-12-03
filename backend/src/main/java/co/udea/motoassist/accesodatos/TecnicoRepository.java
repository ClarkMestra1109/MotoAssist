package co.udea.motoassist.accesodatos;

import co.udea.motoassist.dominio.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
import java.time.*;

public interface TecnicoRepository extends JpaRepository<Tecnico, Long> {

    Optional<Tecnico> findByUsuario(Usuario usuario);
    List<Tecnico> findByDisponibilidadAndHabilitadoTrueAndSimuladoFalse(EstadoTecnico disponibilidad);
    Optional<Tecnico> findFirstBySimuladoTrue();
}
