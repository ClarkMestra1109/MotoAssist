package co.udea.motoassist.accesodatos;

import org.springframework.stereotype.Component;
import java.math.BigDecimal;

/**
 * Pasarela simulada (deuda tecnica 4 del documento). Rechaza las tarjetas que terminan en 0000,
 * igual que el prototipo, y aprueba el resto.
 */
@Component
public class PasarelaPagoAdapter implements IPasarelaPago {
    @Override
    public Boolean realizarPago(BigDecimal valor, String referencia, String numeroTarjeta) {
        String tarjeta = numeroTarjeta == null ? "" : numeroTarjeta.replaceAll("\\s", "");
        return tarjeta.length() >= 12 && !tarjeta.endsWith("0000");
    }

    @Override
    public Boolean verificarPago(String referencia) { return referencia != null && !referencia.isBlank(); }
}
