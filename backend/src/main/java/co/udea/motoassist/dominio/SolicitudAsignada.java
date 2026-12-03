package co.udea.motoassist.dominio;



public class SolicitudAsignada implements EstadoSolicitud {
    @Override public CodigoEstado codigo() { return CodigoEstado.ASIGNADA; }
    @Override public boolean permiteSeguimiento() { return true; }
    @Override public boolean permiteAsignar() { return false; }
    @Override public boolean permiteIniciar() { return true; }

    @Override
    public void finalizar(SolicitudAsistencia solicitud) {
        solicitud.cambiarEstado(CodigoEstado.FINALIZADA);
    }

    @Override
    public void cancelar(SolicitudAsistencia solicitud) {
        solicitud.cambiarEstado(CodigoEstado.CANCELADA);
    }
}
