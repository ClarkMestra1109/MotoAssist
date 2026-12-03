package co.udea.motoassist.dominio;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "mantenimiento")
public class Mantenimiento {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "vehiculo_id")
    private Vehiculo vehiculo;

    @Column(nullable = false)
    private String tipoServicio;

    @Column(nullable = false)
    private LocalDate fecha;

    private Integer kilometraje;

    private String descripcion;

    private String lugar;

    protected Mantenimiento() { }

    public Mantenimiento(Vehiculo vehiculo, String tipoServicio, LocalDate fecha, Integer kilometraje, String lugar) {
        this.vehiculo = vehiculo;
        this.tipoServicio = tipoServicio;
        this.fecha = fecha;
        this.kilometraje = kilometraje;
        this.lugar = lugar;
    }

    public void actualizarDescripcion(String descripcion) { this.descripcion = descripcion; }

    public Long getId() { return id; }
    public Vehiculo getVehiculo() { return vehiculo; }
    public String getTipoServicio() { return tipoServicio; }
    public LocalDate getFecha() { return fecha; }
    public Integer getKilometraje() { return kilometraje; }
    public String getDescripcion() { return descripcion; }
    public String getLugar() { return lugar; }
}
