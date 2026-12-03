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
@RequestMapping("/api/auth")
public class AutenticacionController {
    private final AutenticacionService autenticacionService;

    public AutenticacionController(AutenticacionService autenticacionService) {
        this.autenticacionService = autenticacionService;
    }

    @PostMapping("/registro")
    @ResponseStatus(HttpStatus.CREATED)
    public Sesion registrar(@Valid @RequestBody RegistroRequest solicitud) {
        return autenticacionService.registrarConductor(solicitud);
    }

    @PostMapping("/login")
    public Sesion iniciarSesion(@Valid @RequestBody LoginRequest solicitud) {
        return autenticacionService.login(solicitud.email(), solicitud.password(), solicitud.role());
    }

    @PostMapping("/registro-tecnico")
    public ResultadoRegistro registrarTecnico(@Valid @RequestBody RegistroTecnicoRequest solicitud) {
        return autenticacionService.registrarTecnico(solicitud);
    }

    @PostMapping("/registro-taller")
    public ResultadoRegistro registrarTaller(@Valid @RequestBody RegistroTallerRequest solicitud) {
        return autenticacionService.registrarTaller(solicitud);
    }

    @GetMapping("/correo-disponible")
    public Map<String, Boolean> correoDisponible(@RequestParam String email) {
        return Map.of("available", autenticacionService.correoDisponible(email));
    }

    @GetMapping("/nit-disponible")
    public Map<String, Boolean> nitDisponible(@RequestParam String nit) {
        return Map.of("available", autenticacionService.nitDisponible(nit));
    }
}
