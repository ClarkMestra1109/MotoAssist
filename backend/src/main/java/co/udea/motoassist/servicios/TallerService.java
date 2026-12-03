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
public class TallerService {
    private final TallerEspecializadoRepository tallerRepository;
    private final UsuarioRepository usuarioRepository;

    public TallerService(TallerEspecializadoRepository tallerRepository, UsuarioRepository usuarioRepository) {
        this.tallerRepository = tallerRepository;
        this.usuarioRepository = usuarioRepository;
    }

    public TallerEspecializado perfil(String email) {
        Usuario usuario = usuarioRepository.findByEmail(email)
                .orElseThrow(() -> new ReglaNegocioException(404, "Cuenta no encontrada."));
        return tallerRepository.findByUsuario(usuario)
                .orElseThrow(() -> new ReglaNegocioException(404, "No encontramos el perfil del taller."));
    }

    public List<TallerEspecializado> directorio() { return tallerRepository.findByHabilitadoTrueOrderByNombreAsc(); }

    public TallerEspecializado actualizarInformacion(String email, String direccion, String horario) {
        if (direccion == null || direccion.isBlank() || horario == null || horario.isBlank()) {
            throw new ReglaNegocioException(400, "Completa la dirección y el horario.");
        }
        TallerEspecializado taller = perfil(email);
        taller.actualizarInformacion(direccion.trim(), horario.trim());
        return taller;
    }
}
