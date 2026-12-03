package co.udea.motoassist.dominio;

import jakarta.persistence.*;

/** Un tecnico que rechazo una solicitud no vuelve a recibirla. */
@Entity
@Table(name = "rechazo_solicitud")
public class RechazoSolicitud {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long solicitudId;

    @Column(nullable = false)
    private Long tecnicoId;

    protected RechazoSolicitud() { }

    public RechazoSolicitud(Long solicitudId, Long tecnicoId) {
        this.solicitudId = solicitudId;
        this.tecnicoId = tecnicoId;
    }

    public Long getSolicitudId() { return solicitudId; }
    public Long getTecnicoId() { return tecnicoId; }
}
