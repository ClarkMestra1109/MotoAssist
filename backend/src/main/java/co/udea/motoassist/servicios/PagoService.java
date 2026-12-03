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
public class PagoService {
    private final IPasarelaPago pasarela;
    private final RegistroPagoRepository registroPagoRepository;

    public PagoService(IPasarelaPago pasarela, RegistroPagoRepository registroPagoRepository) {
        this.pasarela = pasarela;
        this.registroPagoRepository = registroPagoRepository;
    }

    public Boolean procesarPago(Suscripcion suscripcion, String numeroTarjeta) {
        Plan plan = suscripcion.getPlan();
        return cobrar(suscripcion.getUsuario(), "Suscripción plan " + plan.getNombre(), plan.getPrecioMensual(), numeroTarjeta);
    }

    public Boolean procesarInscripcion(Usuario prestador, BigDecimal valor, String numeroTarjeta) {
        return cobrar(prestador, "Inscripción mensual", valor, numeroTarjeta);
    }

    /** Cobra y deja registro (sin guardar el numero de tarjeta). Si el usuario aun no existe solo se cobra. */
    public Boolean cobrar(Usuario usuario, String concepto, BigDecimal valor, String numeroTarjeta) {
        String referencia = "PAG-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        boolean aprobado = Boolean.TRUE.equals(pasarela.realizarPago(valor, referencia, numeroTarjeta));
        if (usuario != null) {
            registroPagoRepository.save(new RegistroPago(usuario, concepto, valor, referencia, aprobado, ultimosCuatro(numeroTarjeta)));
        }
        return aprobado;
    }

    private static String ultimosCuatro(String tarjeta) {
        String limpia = tarjeta == null ? "" : tarjeta.replaceAll("\\s", "");
        return limpia.length() >= 4 ? limpia.substring(limpia.length() - 4) : "";
    }
}
