package co.udea.motoassist.dominio;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "alerta_mantenimiento")
public class AlertaMantenimiento {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "vehiculo_id")
    private Vehiculo vehiculo;

    @Column(nullable = false)
    private String titulo;

    private Integer kmDisparo;

    private LocalDate fechaDisparo;

    /** true cuando ya se envio la notificacion de esta alerta. */
    private boolean notificada;

    protected AlertaMantenimiento() { }

    public AlertaMantenimiento(Vehiculo vehiculo, String titulo, Integer kmDisparo, LocalDate fechaDisparo) {
        this.vehiculo = vehiculo;
        this.titulo = titulo;
        this.kmDisparo = kmDisparo;
        this.fechaDisparo = fechaDisparo;
    }

    public void reprogramarPorKilometraje(Integer nuevoKm) {
        this.kmDisparo = nuevoKm;
        this.notificada = false;
    }

    public void marcarNotificada() { this.notificada = true; }

    public Long getId() { return id; }
    public Vehiculo getVehiculo() { return vehiculo; }
    public String getTitulo() { return titulo; }
    public Integer getKmDisparo() { return kmDisparo; }
    public LocalDate getFechaDisparo() { return fechaDisparo; }
    public boolean isNotificada() { return notificada; }
}
