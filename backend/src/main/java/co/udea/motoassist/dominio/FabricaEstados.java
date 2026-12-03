package co.udea.motoassist.dominio;



/** Traduce el codigo guardado en base de datos al objeto de estado correspondiente. */
public final class FabricaEstados {
    private FabricaEstados() { }

    public static EstadoSolicitud de(CodigoEstado codigo) {
        return switch (codigo) {
            case REGISTRADA -> new SolicitudRegistrada();
            case NOTIFICADA -> new SolicitudNotificada();
            case ASIGNADA -> new SolicitudAsignada();
            case EN_CURSO -> new SolicitudEnCurso();
            case FINALIZADA -> new SolicitudFinalizada();
            case CANCELADA -> new SolicitudCancelada();
        };
    }
}
