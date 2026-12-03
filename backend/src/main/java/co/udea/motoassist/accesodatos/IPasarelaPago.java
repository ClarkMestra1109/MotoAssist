package co.udea.motoassist.accesodatos;

import java.math.BigDecimal;

/** Puerto hacia la pasarela de pagos. La implementacion real se puede cambiar sin tocar los servicios. */
public interface IPasarelaPago {
    Boolean realizarPago(BigDecimal valor, String referencia, String numeroTarjeta);
    Boolean verificarPago(String referencia);
}
