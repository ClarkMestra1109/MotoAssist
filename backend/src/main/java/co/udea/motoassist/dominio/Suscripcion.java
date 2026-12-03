package co.udea.motoassist.dominio;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "suscripcion")
public class Suscripcion {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false)
    @JoinColumn(name = "usuario_id", unique = true)
    private Usuario usuario;

    @ManyToOne(optional = false)
    @JoinColumn(name = "plan_id")
    private Plan plan;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EstadoSuscripcion estado;

    @Column(nullable = false)
    private LocalDate fechaInicio;

    @Column(nullable = false)
    private LocalDate fechaFin;

    protected Suscripcion() { }

    public Suscripcion(Usuario usuario, Plan plan, LocalDate fechaInicio) {
        this.usuario = usuario;
        renovar(plan, fechaInicio);
    }

    /** Una suscripcion cancelada sigue siendo valida hasta el fin del periodo pagado. */
    public Boolean esValida(LocalDate fecha) {
        return estado != EstadoSuscripcion.VENCIDA && !fecha.isBefore(fechaInicio) && !fecha.isAfter(fechaFin);
    }

    public void cancelar() { this.estado = EstadoSuscripcion.CANCELADA; }

    public void cambiarEstado(EstadoSuscripcion nuevoEstado) { this.estado = nuevoEstado; }

    public void renovar(Plan nuevoPlan, LocalDate inicio) {
        this.plan = nuevoPlan;
        this.estado = EstadoSuscripcion.ACTIVA;
        this.fechaInicio = inicio;
        this.fechaFin = inicio.plusMonths(1);
    }

    public void cambiarPlan(Plan nuevoPlan) {
        this.plan = nuevoPlan;
        this.estado = EstadoSuscripcion.ACTIVA;
    }

    public Long getId() { return id; }
    public Usuario getUsuario() { return usuario; }
    public Plan getPlan() { return plan; }
    public EstadoSuscripcion getEstado() { return estado; }
    public LocalDate getFechaInicio() { return fechaInicio; }
    public LocalDate getFechaFin() { return fechaFin; }
}
