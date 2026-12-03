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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.interceptor.TransactionAspectSupport;

@Service
@Transactional
public class AutenticacionService {
    private final UsuarioRepository usuarioRepository;
    private final TecnicoRepository tecnicoRepository;
    private final TallerEspecializadoRepository tallerRepository;
    private final PasswordEncoder codificador;
    private final JwtService jwtService;
    private final PagoService pagoService;
    private final GeolocalizacionService geolocalizacion;
    private final BigDecimal precioTecnico;
    private final BigDecimal precioTaller;

    public AutenticacionService(UsuarioRepository usuarioRepository, TecnicoRepository tecnicoRepository,
                                TallerEspecializadoRepository tallerRepository, PasswordEncoder codificador,
                                JwtService jwtService, PagoService pagoService, GeolocalizacionService geolocalizacion,
                                @Value("${app.precios.inscripcion-tecnico}") BigDecimal precioTecnico,
                                @Value("${app.precios.inscripcion-taller}") BigDecimal precioTaller) {
        this.usuarioRepository = usuarioRepository;
        this.tecnicoRepository = tecnicoRepository;
        this.tallerRepository = tallerRepository;
        this.codificador = codificador;
        this.jwtService = jwtService;
        this.pagoService = pagoService;
        this.geolocalizacion = geolocalizacion;
        this.precioTecnico = precioTecnico;
        this.precioTaller = precioTaller;
    }

    @Transactional(readOnly = true)
    public boolean correoDisponible(String email) { return !usuarioRepository.existsByEmail(normalizar(email)); }

    @Transactional(readOnly = true)
    public boolean nitDisponible(String nit) { return !tallerRepository.existsByNit(soloDigitos(nit)); }

    /** HU-01: registro del conductor. */
    public Sesion registrarConductor(RegistroRequest solicitud) {
        String email = normalizar(solicitud.email());
        if (usuarioRepository.existsByEmail(email)) throw new ReglaNegocioException(409, "El correo ya está registrado");
        Usuario usuario = usuarioRepository.save(new Usuario(solicitud.name().trim(), email,
                codificador.encode(solicitud.password()), null, Rol.CONDUCTOR));
        return sesion(usuario);
    }

    /** HU-09: la cuenta del tecnico solo se crea si el pago de la inscripcion es aprobado. */
    public ResultadoRegistro registrarTecnico(RegistroTecnicoRequest solicitud) {
        String email = normalizar(solicitud.email());
        if (usuarioRepository.existsByEmail(email)) throw new ReglaNegocioException(409, "El correo ya está registrado.");
        if (soloDigitos(solicitud.phone()).length() < 10) throw new ReglaNegocioException(400, "Ingresa un celular válido.");

        Usuario usuario = usuarioRepository.save(new Usuario(solicitud.name().trim(), email,
                codificador.encode(solicitud.password()), solicitud.phone().trim(), Rol.TECNICO));
        if (!pagoService.procesarInscripcion(usuario, precioTecnico, solicitud.cardNumber())) {
            TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
            return new ResultadoRegistro("rejected", "El pago de la inscripción fue rechazado. Puedes intentarlo de nuevo.", null);
        }
        double[] punto = geolocalizacion.geocodificar(solicitud.coverageZone());
        tecnicoRepository.save(new Tecnico(usuario, solicitud.specialties(), solicitud.coverageZone().trim(),
                punto[0], punto[1], false));
        return new ResultadoRegistro("success", "Inscripción exitosa.", sesion(usuario));
    }

    /** HU-11: el taller solo se registra si el pago de la inscripcion es aprobado. */
    public ResultadoRegistro registrarTaller(RegistroTallerRequest solicitud) {
        String email = normalizar(solicitud.email());
        String nit = soloDigitos(solicitud.nit());
        if (nit.length() < 9) throw new ReglaNegocioException(400, "Ingresa un NIT o identificación válido.");
        if (tallerRepository.existsByNit(nit)) throw new ReglaNegocioException(409, "Ya existe un taller registrado con este NIT.");
        if (usuarioRepository.existsByEmail(email)) throw new ReglaNegocioException(409, "El correo ya está registrado.");

        Usuario usuario = usuarioRepository.save(new Usuario(solicitud.name().trim(), email,
                codificador.encode(solicitud.password()), null, Rol.TALLER));
        if (!pagoService.procesarInscripcion(usuario, precioTaller, solicitud.cardNumber())) {
            TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
            return new ResultadoRegistro("rejected", "El pago de la inscripción fue rechazado. Puedes intentarlo de nuevo.", null);
        }
        double[] punto = geolocalizacion.geocodificar(solicitud.address());
        tallerRepository.save(new TallerEspecializado(usuario, solicitud.name().trim(), nit, solicitud.address().trim(),
                solicitud.hours().trim(), solicitud.services(), punto[0], punto[1]));
        return new ResultadoRegistro("success", "Taller registrado.", sesion(usuario));
    }

    @Transactional(readOnly = true)
    public Sesion login(String email, String password, String rolSolicitado) {
        Usuario usuario = usuarioRepository.findByEmail(normalizar(email)).orElse(null);
        Rol rol = rolDe(rolSolicitado);
        if (usuario == null || !codificador.matches(password, usuario.getPasswordHash())
                || (rol != null && usuario.getRol() != rol)) {
            throw new ReglaNegocioException(401, "El correo o la contraseña son incorrectos.");
        }
        if (usuario.getRol() == Rol.TECNICO && !tecnicoRepository.findByUsuario(usuario).map(Tecnico::isHabilitado).orElse(false)) {
            throw new ReglaNegocioException(403, "La cuenta aún no está habilitada. Completa el pago de la inscripción.");
        }
        return sesion(usuario);
    }

    private Sesion sesion(Usuario usuario) {
        return new Sesion(jwtService.generar(usuario.getEmail(), usuario.getRol()), usuario.getRol().name(),
                usuario.getNombre(), usuario.getEmail());
    }

    private static Rol rolDe(String texto) {
        if (texto == null) return null;
        return switch (texto.trim().toLowerCase()) {
            case "conductor" -> Rol.CONDUCTOR;
            case "técnico", "tecnico" -> Rol.TECNICO;
            case "taller" -> Rol.TALLER;
            default -> null;
        };
    }

    private static String normalizar(String email) { return email == null ? "" : email.trim().toLowerCase(); }

    private static String soloDigitos(String texto) { return texto == null ? "" : texto.replaceAll("\\D", ""); }
}
