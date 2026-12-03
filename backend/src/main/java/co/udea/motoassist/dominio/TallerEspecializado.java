package co.udea.motoassist.dominio;

import jakarta.persistence.*;
import java.util.Arrays;
import java.util.List;

@Entity
@Table(name = "taller")
public class TallerEspecializado {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false)
    @JoinColumn(name = "usuario_id", unique = true)
    private Usuario usuario;

    @Column(nullable = false)
    private String nombre;

    @Column(nullable = false, unique = true)
    private String nit;

    @Column(nullable = false)
    private String direccion;

    @Column(nullable = false)
    private String horario;

    /** Servicios separados por punto y coma. */
    @Column(nullable = false, length = 500)
    private String servicios;

    private boolean habilitado;

    private Double latitud;
    private Double longitud;

    protected TallerEspecializado() { }

    public TallerEspecializado(Usuario usuario, String nombre, String nit, String direccion, String horario,
                               List<String> servicios, Double latitud, Double longitud) {
        this.usuario = usuario;
        this.nombre = nombre;
        this.nit = nit;
        this.direccion = direccion;
        this.horario = horario;
        this.servicios = String.join(";", servicios);
        this.latitud = latitud;
        this.longitud = longitud;
        this.habilitado = true;
    }

    public void actualizarInformacion(String direccion, String horario) {
        this.direccion = direccion;
        this.horario = horario;
    }

    public List<String> getServiciosLista() {
        return servicios.isBlank() ? List.of() : Arrays.asList(servicios.split(";"));
    }

    public Long getId() { return id; }
    public Usuario getUsuario() { return usuario; }
    public String getNombre() { return nombre; }
    public String getNit() { return nit; }
    public String getDireccion() { return direccion; }
    public String getHorario() { return horario; }
    public boolean isHabilitado() { return habilitado; }
    public Double getLatitud() { return latitud; }
    public Double getLongitud() { return longitud; }
}
