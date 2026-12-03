package co.udea.motoassist.dominio;



public class SolicitudEnCurso implements EstadoSolicitud {
    @Override public CodigoEstado codigo() { return CodigoEstado.EN_CURSO; }
    @Override public boolean permiteSeguimiento() { return true; }
    @Override public boolean permiteAsignar() { return false; }
    @Override public boolean permiteIniciar() { return false; }

    @Override
    public void finalizar(SolicitudAsistencia solicitud) {
        solicitud.cambiarEstado(CodigoEstado.FINALIZADA);
    }

    @Override
    public void cancelar(SolicitudAsistencia solicitud) {
        solicitud.cambiarEstado(CodigoEstado.CANCELADA);
    }
}
