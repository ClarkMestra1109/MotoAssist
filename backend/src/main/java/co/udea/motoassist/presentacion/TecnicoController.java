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
@RequestMapping("/api/tecnico")
public class TecnicoController {
    private final TecnicoService tecnicoService;
    private final VistaAssembler vista;

    public TecnicoController(TecnicoService tecnicoService, VistaAssembler vista) {
        this.tecnicoService = tecnicoService;
        this.vista = vista;
    }

    @GetMapping("/panel")
    public TecnicoPanelDto panel(Authentication auth) { return vista.panelTecnico(tecnicoService.obtener(auth.getName())); }

    @PutMapping("/disponibilidad")
    public TecnicoPanelDto disponibilidad(Authentication auth, @RequestBody DisponibilidadRequest solicitud) {
        tecnicoService.cambiarDisponibilidad(auth.getName(), solicitud.available());
        return panel(auth);
    }

    @PostMapping("/solicitudes/{id}/aceptar")
    public TecnicoPanelDto aceptar(Authentication auth, @PathVariable Long id) {
        tecnicoService.aceptar(auth.getName(), id);
        return panel(auth);
    }

    @PostMapping("/solicitudes/{id}/rechazar")
    public TecnicoPanelDto rechazar(Authentication auth, @PathVariable Long id) {
        tecnicoService.rechazar(auth.getName(), id);
        return panel(auth);
    }

    @PostMapping("/solicitudes/{id}/finalizar")
    public TecnicoPanelDto finalizar(Authentication auth, @PathVariable Long id) {
        tecnicoService.finalizar(auth.getName(), id);
        return panel(auth);
    }
}
