package co.udea.motoassist.accesodatos;

import co.udea.motoassist.dominio.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
import java.time.*;

public interface SolicitudAsistenciaRepository extends JpaRepository<SolicitudAsistencia, Long> {

    List<SolicitudAsistencia> findByUsuarioOrderByFechaHoraAsc(Usuario usuario);
    List<SolicitudAsistencia> findByEstadoInOrderByFechaHoraAsc(Collection<CodigoEstado> estados);
    List<SolicitudAsistencia> findByTecnicoAsignadoAndEstadoIn(Tecnico tecnico, Collection<CodigoEstado> estados);
    long countByUsuarioAndEstadoAndFechaHoraGreaterThanEqual(Usuario usuario, CodigoEstado estado, LocalDateTime desde);
    boolean existsByUsuarioAndEstadoIn(Usuario usuario, Collection<CodigoEstado> estados);
}
