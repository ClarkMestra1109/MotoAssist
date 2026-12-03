package co.udea.motoassist.dominio;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** PU-06, PU-07 y PU-08 de la sección 7.3 del documento, más las transiciones del patrón State. */
class SolicitudAsistenciaTest {
    private final Usuario conductor = new Usuario("Laura", "laura@correo.com", "hash", null, Rol.CONDUCTOR);
    private final Usuario usuarioTecnico = new Usuario("Andrés", "andres@correo.com", "hash", "3001112233", Rol.TECNICO);
    private final Tecnico tecnico = new Tecnico(usuarioTecnico, List.of("Mecánica general"), "Medellín", 6.24, -75.58, false);

    private SolicitudAsistencia nuevaSolicitud() {
        return new SolicitudAsistencia(conductor, null, "Pinchazo", "El Poblado", 6.20, -75.56, 5.0);
    }

    @Test
    void asignarTecnico_solicitudNotificada_quedaAsociadaYAsignada() {
        SolicitudAsistencia solicitud = nuevaSolicitud();
        solicitud.cambiarEstado(CodigoEstado.NOTIFICADA);

        solicitud.asignarTecnico(tecnico, 5);

        assertEquals(tecnico, solicitud.getTecnicoAsignado());
        assertEquals(CodigoEstado.ASIGNADA, solicitud.getEstado());
    }

    @Test
    void asignarTecnico_solicitudYaAsignada_lanzaExcepcion() {
        SolicitudAsistencia solicitud = nuevaSolicitud();
        solicitud.asignarTecnico(tecnico, 5);

        assertThrows(ReglaNegocioException.class, () -> solicitud.asignarTecnico(tecnico, 5));
    }

    @Test
    void permiteSeguimiento_solicitudRegistrada_devuelveFalse() {
        assertFalse(new SolicitudRegistrada().permiteSeguimiento());
    }

    @Test
    void permiteSeguimiento_solicitudAsignadaYEnCurso_devuelveTrue() {
        assertTrue(new SolicitudAsignada().permiteSeguimiento());
        assertTrue(new SolicitudEnCurso().permiteSeguimiento());
    }

    @Test
    void cancelar_solicitudRegistrada_pasaACancelada() {
        SolicitudAsistencia solicitud = nuevaSolicitud();
        solicitud.cancelar();
        assertEquals(CodigoEstado.CANCELADA, solicitud.getEstado());
    }

    @Test
    void cancelar_solicitudFinalizada_lanzaExcepcionYNoCambiaElEstado() {
        SolicitudAsistencia solicitud = nuevaSolicitud();
        solicitud.asignarTecnico(tecnico, 5);
        solicitud.finalizar();

        assertThrows(ReglaNegocioException.class, solicitud::cancelar);
        assertEquals(CodigoEstado.FINALIZADA, solicitud.getEstado());
    }

    @Test
    void finalizar_solicitudSinTecnico_lanzaExcepcion() {
        SolicitudAsistencia solicitud = nuevaSolicitud();
        assertThrows(ReglaNegocioException.class, solicitud::finalizar);
    }
}
