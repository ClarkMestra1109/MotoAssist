package co.udea.motoassist.dominio;



public class SolicitudNotificada implements EstadoSolicitud {
    @Override public CodigoEstado codigo() { return CodigoEstado.NOTIFICADA; }
    @Override public boolean permiteSeguimiento() { return false; }
    @Override public boolean permiteAsignar() { return true; }
    @Override public boolean permiteIniciar() { return false; }

    @Override
    public void finalizar(SolicitudAsistencia solicitud) {
        throw new ReglaNegocioException(409, "La solicitud aún no tiene un técnico asignado.");
    }

    @Override
    public void cancelar(SolicitudAsistencia solicitud) {
        solicitud.cambiarEstado(CodigoEstado.CANCELADA);
    }
}
