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

@RestController
@RequestMapping("/api/taller")
public class TallerController {
    private final TallerService tallerService;
    private final VistaAssembler vista;

    public TallerController(TallerService tallerService, VistaAssembler vista) {
        this.tallerService = tallerService;
        this.vista = vista;
    }

    @GetMapping("/perfil")
    public TallerDto perfil(Authentication auth) { return vista.taller(tallerService.perfil(auth.getName())); }

    @PutMapping("/perfil")
    public TallerDto actualizar(Authentication auth, @RequestBody ActualizarTallerRequest solicitud) {
        return vista.taller(tallerService.actualizarInformacion(auth.getName(), solicitud.address(), solicitud.hours()));
    }
}
