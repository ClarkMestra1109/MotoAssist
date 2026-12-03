package co.udea.motoassist.dominio;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "solicitud_asistencia")
public class SolicitudAsistencia {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Control de concurrencia optimista: evita que dos tecnicos tomen la misma solicitud. */
    @Version
    private Long version;

    @ManyToOne(optional = false)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;

    @ManyToOne
    @JoinColumn(name = "vehiculo_id")
    private Vehiculo vehiculo;

    @Column(nullable = false)
    private String tipoEmergencia;

    @Column(nullable = false)
    private String ubicacion;

    private Double latitud;
    private Double longitud;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CodigoEstado estado;

    @Column(nullable = false)
    private LocalDateTime fechaHora;

    @ManyToOne
    @JoinColumn(name = "tecnico_id")
    private Tecnico tecnicoAsignado;

    @Column(nullable = false)
    private Double radioKm;

    private Integer etaInicialMin;
    private LocalDateTime ultimaAmpliacion;
    private LocalDateTime asignadaEn;
    private LocalDateTime enCursoDesde;
    private LocalDateTime llegadaEn;

    protected SolicitudAsistencia() { }

    public SolicitudAsistencia(Usuario usuario, Vehiculo vehiculo, String tipoEmergencia, String ubicacion,
                               Double latitud, Double longitud, Double radioInicialKm) {
        this.usuario = usuario;
        this.vehiculo = vehiculo;
        this.tipoEmergencia = tipoEmergencia;
        this.ubicacion = ubicacion;
        this.latitud = latitud;
        this.longitud = longitud;
        this.radioKm = radioInicialKm;
        this.estado = CodigoEstado.REGISTRADA;
        this.fechaHora = LocalDateTime.now();
        this.ultimaAmpliacion = this.fechaHora;
    }

    public EstadoSolicitud getEstadoActual() { return FabricaEstados.de(estado); }

    public Boolean puedeConsultarSeguimiento() { return getEstadoActual().permiteSeguimiento(); }

    public void cambiarEstado(CodigoEstado nuevoEstado) { this.estado = nuevoEstado; }

    public void asignarTecnico(Tecnico tecnico, Integer etaInicialMin) {
        if (!getEstadoActual().permiteAsignar()) {
            throw new ReglaNegocioException(409, "La solicitud ya fue tomada por otro técnico.");
        }
        this.tecnicoAsignado = tecnico;
        this.etaInicialMin = etaInicialMin;
        this.asignadaEn = LocalDateTime.now();
        this.estado = CodigoEstado.ASIGNADA;
    }

    public void iniciarDesplazamiento() {
        if (!getEstadoActual().permiteIniciar()) {
            throw new ReglaNegocioException(409, "La solicitud no está lista para iniciar el desplazamiento.");
        }
        this.enCursoDesde = LocalDateTime.now();
        this.estado = CodigoEstado.EN_CURSO;
    }

    public void registrarLlegada() { this.llegadaEn = LocalDateTime.now(); }

    public void ampliarRadio(double nuevoRadioKm) {
        this.radioKm = nuevoRadioKm;
        this.ultimaAmpliacion = LocalDateTime.now();
    }

    public void finalizar() { getEstadoActual().finalizar(this); }

    public void cancelar() { getEstadoActual().cancelar(this); }

    public boolean estaAbierta() {
        return estado != CodigoEstado.FINALIZADA && estado != CodigoEstado.CANCELADA;
    }

    public Long getId() { return id; }
    public Usuario getUsuario() { return usuario; }
    public Vehiculo getVehiculo() { return vehiculo; }
    public String getTipoEmergencia() { return tipoEmergencia; }
    public String getUbicacion() { return ubicacion; }
    public Double getLatitud() { return latitud; }
    public Double getLongitud() { return longitud; }
    public CodigoEstado getEstado() { return estado; }
    public LocalDateTime getFechaHora() { return fechaHora; }
    public Tecnico getTecnicoAsignado() { return tecnicoAsignado; }
    public Double getRadioKm() { return radioKm; }
    public Integer getEtaInicialMin() { return etaInicialMin; }
    public LocalDateTime getUltimaAmpliacion() { return ultimaAmpliacion; }
    public LocalDateTime getAsignadaEn() { return asignadaEn; }
    public LocalDateTime getEnCursoDesde() { return enCursoDesde; }
    public LocalDateTime getLlegadaEn() { return llegadaEn; }
}
