package co.udea.motoassist.dominio;

import jakarta.persistence.*;
import java.util.Arrays;
import java.util.List;

@Entity
@Table(name = "tecnico")
public class Tecnico {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false)
    @JoinColumn(name = "usuario_id", unique = true)
    private Usuario usuario;

    /** Especialidades separadas por punto y coma. */
    @Column(nullable = false, length = 500)
    private String especialidades;

    @Column(nullable = false)
    private String zonaCobertura;

    private boolean habilitado;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EstadoTecnico disponibilidad;

    private Double latitud;
    private Double longitud;

    /** true para el tecnico de demostracion que atiende cuando ningun tecnico real acepta. */
    private boolean simulado;

    protected Tecnico() { }

    public Tecnico(Usuario usuario, List<String> especialidades, String zonaCobertura, Double latitud, Double longitud,
                   boolean simulado) {
        this.usuario = usuario;
        this.especialidades = String.join(";", especialidades);
        this.zonaCobertura = zonaCobertura;
        this.latitud = latitud;
        this.longitud = longitud;
        this.simulado = simulado;
        this.habilitado = true;
        this.disponibilidad = EstadoTecnico.NO_DISPONIBLE;
    }

    public void cambiarDisponibilidad(EstadoTecnico estado) { this.disponibilidad = estado; }

    public String getNombre() { return usuario.getNombre(); }

    public List<String> getEspecialidadesLista() {
        return especialidades.isBlank() ? List.of() : Arrays.asList(especialidades.split(";"));
    }

    public Long getId() { return id; }
    public Usuario getUsuario() { return usuario; }
    public String getZonaCobertura() { return zonaCobertura; }
    public boolean isHabilitado() { return habilitado; }
    public EstadoTecnico getDisponibilidad() { return disponibilidad; }
    public Double getLatitud() { return latitud; }
    public Double getLongitud() { return longitud; }
    public boolean isSimulado() { return simulado; }
}
