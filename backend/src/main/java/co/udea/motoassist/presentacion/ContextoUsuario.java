package co.udea.motoassist.presentacion;

import co.udea.motoassist.dominio.*;
import co.udea.motoassist.accesodatos.*;
import co.udea.motoassist.servicios.*;
import co.udea.motoassist.presentacion.dto.*;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import java.time.*;
import java.util.*;
import org.springframework.stereotype.Component;

@Component
public class ContextoUsuario {
    private final UsuarioRepository usuarioRepository;

    public ContextoUsuario(UsuarioRepository usuarioRepository) { this.usuarioRepository = usuarioRepository; }

    public Usuario actual(Authentication autenticacion) {
        return usuarioRepository.findByEmail(autenticacion.getName())
                .orElseThrow(() -> new ReglaNegocioException(401, "Tu sesión expiró. Inicia sesión de nuevo."));
    }
}
