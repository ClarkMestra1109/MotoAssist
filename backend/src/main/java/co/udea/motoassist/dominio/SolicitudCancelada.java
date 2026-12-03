package co.udea.motoassist.dominio;



public class SolicitudCancelada implements EstadoSolicitud {
    @Override public CodigoEstado codigo() { return CodigoEstado.CANCELADA; }
    @Override public boolean permiteSeguimiento() { return false; }
    @Override public boolean permiteAsignar() { return false; }
    @Override public boolean permiteIniciar() { return false; }

    @Override
    public void finalizar(SolicitudAsistencia solicitud) {
        throw new ReglaNegocioException(409, "La solicitud fue cancelada.");
    }

    @Override
    public void cancelar(SolicitudAsistencia solicitud) {
        throw new ReglaNegocioException(409, "La solicitud ya fue cancelada.");
    }
}
