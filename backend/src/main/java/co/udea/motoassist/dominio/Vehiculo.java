package co.udea.motoassist.dominio;

import jakarta.persistence.*;

@Entity
@Table(name = "vehiculo")
public class Vehiculo {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;

    @Column(nullable = false, unique = true)
    private String placa;

    @Column(nullable = false)
    private String marca;

    @Column(nullable = false)
    private String modelo;

    @Column(nullable = false)
    private Integer kilometrajeActual;

    protected Vehiculo() { }

    public Vehiculo(Usuario usuario, String placa, String marca, String modelo, Integer kilometrajeActual) {
        this.usuario = usuario;
        this.placa = placa;
        this.marca = marca;
        this.modelo = modelo;
        this.kilometrajeActual = kilometrajeActual;
    }

    /** El kilometraje nunca disminuye: un valor menor al actual se ignora. */
    public void actualizarKilometraje(Integer nuevoKilometraje) {
        if (nuevoKilometraje != null && nuevoKilometraje > kilometrajeActual) {
            this.kilometrajeActual = nuevoKilometraje;
        }
    }

    public String descripcion() { return marca + " " + modelo + " · " + placa; }

    public Long getId() { return id; }
    public Usuario getUsuario() { return usuario; }
    public String getPlaca() { return placa; }
    public String getMarca() { return marca; }
    public String getModelo() { return modelo; }
    public Integer getKilometrajeActual() { return kilometrajeActual; }
}
