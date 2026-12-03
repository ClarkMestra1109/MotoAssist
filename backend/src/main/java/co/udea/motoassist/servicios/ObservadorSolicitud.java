package co.udea.motoassist.servicios;

import co.udea.motoassist.dominio.SolicitudAsistencia;

/** Patron Observer: quien quiera reaccionar a los cambios de una solicitud implementa esta interfaz. */
public interface ObservadorSolicitud {
    void actualizar(SolicitudAsistencia solicitud);
}
