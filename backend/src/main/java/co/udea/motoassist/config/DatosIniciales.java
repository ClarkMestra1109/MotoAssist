package co.udea.motoassist.config;

import co.udea.motoassist.accesodatos.*;
import co.udea.motoassist.dominio.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

/** Carga los datos base (planes, reglas viales y cuentas de demostracion) la primera vez que arranca. */
@Component
public class DatosIniciales implements CommandLineRunner {
    private final PlanRepository planRepository;
    private final UsuarioRepository usuarioRepository;
    private final VehiculoRepository vehiculoRepository;
    private final SuscripcionRepository suscripcionRepository;
    private final MantenimientoRepository mantenimientoRepository;
    private final AlertaMantenimientoRepository alertaMantenimientoRepository;
    private final TecnicoRepository tecnicoRepository;
    private final TallerEspecializadoRepository tallerRepository;
    private final AlertaVialRepository alertaVialRepository;
    private final ReglaPicoPlacaRepository reglaPicoPlacaRepository;
    private final PasswordEncoder codificador;

    public DatosIniciales(PlanRepository planRepository, UsuarioRepository usuarioRepository,
                          VehiculoRepository vehiculoRepository, SuscripcionRepository suscripcionRepository,
                          MantenimientoRepository mantenimientoRepository,
                          AlertaMantenimientoRepository alertaMantenimientoRepository,
                          TecnicoRepository tecnicoRepository, TallerEspecializadoRepository tallerRepository,
                          AlertaVialRepository alertaVialRepository, ReglaPicoPlacaRepository reglaPicoPlacaRepository,
                          PasswordEncoder codificador) {
        this.planRepository = planRepository;
        this.usuarioRepository = usuarioRepository;
        this.vehiculoRepository = vehiculoRepository;
        this.suscripcionRepository = suscripcionRepository;
        this.mantenimientoRepository = mantenimientoRepository;
        this.alertaMantenimientoRepository = alertaMantenimientoRepository;
        this.tecnicoRepository = tecnicoRepository;
        this.tallerRepository = tallerRepository;
        this.alertaVialRepository = alertaVialRepository;
        this.reglaPicoPlacaRepository = reglaPicoPlacaRepository;
        this.codificador = codificador;
    }

    @Override
    @Transactional
    public void run(String... args) {
        planes();
        picoYPlaca();
        alertasViales();
        cuentaConductorDemo();
        tecnicoDemo();
        tecnicoSimulado();
        tallerDemo();
    }

    private void planes() {
        if (planRepository.count() > 0) return;
        planRepository.save(new Plan("basic", "Básico", new BigDecimal("19900"), 1, 1, true, false, true, false));
        planRepository.save(new Plan("plus", "Plus", new BigDecimal("39900"), 2, 3, true, true, true, false));
        planRepository.save(new Plan("premium", "Premium", new BigDecimal("69900"), 5, null, true, true, true, true));
    }

    /** Datos de ejemplo (deuda tecnica 6): no son las restricciones oficiales. */
    private void picoYPlaca() {
        if (reglaPicoPlacaRepository.count() > 0) return;
        String horario = "5:00 a.m. a 8:00 p.m.";
        String[] digitos = {"1,2", "3,4", "5,6", "7,8", "9,0", "", ""};
        for (int dia = 1; dia <= 7; dia++) {
            reglaPicoPlacaRepository.save(new ReglaPicoPlaca(dia, digitos[dia - 1], horario));
        }
    }

    private void alertasViales() {
        if (alertaVialRepository.count() > 0) {
            List<AlertaVial> existentes = alertaVialRepository.findAll();
            int i = 0;
            for (AlertaVial alerta : existentes) {
                alerta.actualizarInformacion(alerta.getDescripcion(), LocalDateTime.now().minusMinutes(i == 0 ? 15 : 40));
                i++;
            }
            return;
        }
        alertaVialRepository.save(new AlertaVial("Cierre parcial por obras", "Avenida Regional",
                "Avenida Regional, a la altura de la calle 10. Tráfico lento en calzada derecha.",
                LocalDateTime.now().minusMinutes(15)));
        alertaVialRepository.save(new AlertaVial("Accidente leve", "Autopista Sur",
                "Autopista Sur sentido Norte-Sur cerca a la estación Aguacatala.",
                LocalDateTime.now().minusMinutes(40)));
    }

    private void cuentaConductorDemo() {
        if (usuarioRepository.existsByEmail("demo@correo.com")) return;
        Usuario laura = usuarioRepository.save(new Usuario("Laura Restrepo", "demo@correo.com",
                codificador.encode("Demo1234"), "3001234567", Rol.CONDUCTOR));
        Plan plus = planRepository.findByCodigo("plus").orElseThrow();
        suscripcionRepository.save(new Suscripcion(laura, plus, LocalDate.now().minusDays(10)));
        Vehiculo moto = vehiculoRepository.save(new Vehiculo(laura, "KPV42F", "Honda", "CB 190R", 12547));
        mantenimientoRepository.save(new Mantenimiento(moto, "Cambio de aceite", LocalDate.of(2026, 6, 12), 11900, "Taller Ruta 33 · Medellín"));
        mantenimientoRepository.save(new Mantenimiento(moto, "Ajuste y lubricación de cadena", LocalDate.of(2026, 5, 28), 11200, "MotoLab · Envigado"));
        alertaMantenimientoRepository.save(new AlertaMantenimiento(moto, "Cambio de aceite", 15547, null));
        alertaMantenimientoRepository.save(new AlertaMantenimiento(moto, "Revisión tecnomecánica", null, LocalDate.now().plusMonths(3)));
    }

    private void tecnicoDemo() {
        if (usuarioRepository.existsByEmail("tecnico.demo@correo.com")) return;
        Usuario usuario = usuarioRepository.save(new Usuario("Andrés Gómez", "tecnico.demo@correo.com",
                codificador.encode("Demo1234"), "3004567890", Rol.TECNICO));
        tecnicoRepository.save(new Tecnico(usuario, List.of("Mecánica general", "Llantas y pinchazos"),
                "Medellín, Envigado y Sabaneta", 6.2442, -75.5812, false));
    }

    /** Tecnico de demostracion: atiende cuando ningun tecnico real acepta (ver app.demo.*). */
    private void tecnicoSimulado() {
        if (usuarioRepository.existsByEmail("jorge.simulado@motoassist.local")) return;
        Usuario usuario = usuarioRepository.save(new Usuario("Jorge A. Ramírez", "jorge.simulado@motoassist.local",
                codificador.encode(UUID.randomUUID().toString()), "3009990000", Rol.TECNICO));
        Tecnico jorge = new Tecnico(usuario, List.of("Mecánica general", "Llantas y pinchazos"), "Medellín",
                6.2300, -75.5700, true);
        jorge.cambiarDisponibilidad(EstadoTecnico.DISPONIBLE);
        tecnicoRepository.save(jorge);
    }

    private void tallerDemo() {
        if (usuarioRepository.existsByEmail("taller.demo@correo.com")) return;
        Usuario usuario = usuarioRepository.save(new Usuario("MotoLab Envigado", "taller.demo@correo.com",
                codificador.encode("Demo1234"), null, Rol.TALLER));
        tallerRepository.save(new TallerEspecializado(usuario, "MotoLab Envigado", "901456789",
                "Carrera 43A # 30 Sur-22, Envigado", "Lun–Sáb, 8:00 a. m. – 6:00 p. m.",
                List.of("Mantenimiento preventivo", "Cambio de aceite", "Frenos"), 6.1759, -75.5917));
    }
}
