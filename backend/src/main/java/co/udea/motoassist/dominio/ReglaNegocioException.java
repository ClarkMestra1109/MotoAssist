package co.udea.motoassist.dominio;



/** Error de regla de negocio. Lleva el codigo HTTP sugerido para que la capa de presentacion lo traduzca. */
public class ReglaNegocioException extends RuntimeException {
    private final int estadoHttp;

    public ReglaNegocioException(int estadoHttp, String mensaje) {
        super(mensaje);
        this.estadoHttp = estadoHttp;
    }

    public int getEstadoHttp() { return estadoHttp; }
}
