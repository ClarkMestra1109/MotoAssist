package co.udea.motoassist.dominio;



/** Patron State: cada estado de la solicitud decide que operaciones permite. */
public interface EstadoSolicitud {
    CodigoEstado codigo();
    boolean permiteSeguimiento();
    boolean permiteAsignar();
    boolean permiteIniciar();
    void finalizar(SolicitudAsistencia solicitud);
    void cancelar(SolicitudAsistencia solicitud);
}
