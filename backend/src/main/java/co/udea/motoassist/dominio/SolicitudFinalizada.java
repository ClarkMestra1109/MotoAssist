package co.udea.motoassist.dominio;



public class SolicitudFinalizada implements EstadoSolicitud {
    @Override public CodigoEstado codigo() { return CodigoEstado.FINALIZADA; }
    @Override public boolean permiteSeguimiento() { return false; }
    @Override public boolean permiteAsignar() { return false; }
    @Override public boolean permiteIniciar() { return false; }

    @Override
    public void finalizar(SolicitudAsistencia solicitud) {
        throw new ReglaNegocioException(409, "La solicitud ya fue finalizada.");
    }

    @Override
    public void cancelar(SolicitudAsistencia solicitud) {
        throw new ReglaNegocioException(409, "La solicitud ya finalizó y no se puede cancelar.");
    }
}
