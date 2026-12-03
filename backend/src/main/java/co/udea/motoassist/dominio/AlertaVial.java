package co.udea.motoassist.dominio;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "alerta_vial")
public class AlertaVial {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String tipo;

    @Column(nullable = false)
    private String zona;

    @Column(nullable = false, length = 500)
    private String descripcion;

    @Column(nullable = false)
    private LocalDateTime fechaActualizacion;

    protected AlertaVial() { }

    public AlertaVial(String tipo, String zona, String descripcion, LocalDateTime fechaActualizacion) {
        this.tipo = tipo;
        this.zona = zona;
        this.descripcion = descripcion;
        this.fechaActualizacion = fechaActualizacion;
    }

    public void actualizarInformacion(String descripcion, LocalDateTime fecha) {
        this.descripcion = descripcion;
        this.fechaActualizacion = fecha;
    }

    public Long getId() { return id; }
    public String getTipo() { return tipo; }
    public String getZona() { return zona; }
    public String getDescripcion() { return descripcion; }
    public LocalDateTime getFechaActualizacion() { return fechaActualizacion; }
}
