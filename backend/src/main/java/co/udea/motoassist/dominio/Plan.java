package co.udea.motoassist.dominio;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "plan")
public class Plan {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String codigo;

    @Column(nullable = false)
    private String nombre;

    @Column(nullable = false)
    private BigDecimal precioMensual;

    @Column(nullable = false)
    private Integer maxVehiculos;

    /** null significa asistencias ilimitadas. */
    private Integer maxAsistencias;

    private boolean incluyeMantenimiento;
    private boolean incluyeHistorial;
    private boolean incluyeAlertasViales;
    private boolean prioridadTecnico;

    protected Plan() { }

    public Plan(String codigo, String nombre, BigDecimal precioMensual, int maxVehiculos, Integer maxAsistencias,
                boolean incluyeMantenimiento, boolean incluyeHistorial, boolean incluyeAlertasViales,
                boolean prioridadTecnico) {
        this.codigo = codigo;
        this.nombre = nombre;
        this.precioMensual = precioMensual;
        this.maxVehiculos = maxVehiculos;
        this.maxAsistencias = maxAsistencias;
        this.incluyeMantenimiento = incluyeMantenimiento;
        this.incluyeHistorial = incluyeHistorial;
        this.incluyeAlertasViales = incluyeAlertasViales;
        this.prioridadTecnico = prioridadTecnico;
    }

    /** Experto en informacion: el plan conoce sus limites. */
    public Boolean permiteVehiculos(Integer cantidad) { return cantidad <= maxVehiculos; }

    public Boolean permiteAsistencias(Integer cantidad) { return maxAsistencias == null || cantidad <= maxAsistencias; }

    public Long getId() { return id; }
    public String getCodigo() { return codigo; }
    public String getNombre() { return nombre; }
    public BigDecimal getPrecioMensual() { return precioMensual; }
    public Integer getMaxVehiculos() { return maxVehiculos; }
    public Integer getMaxAsistencias() { return maxAsistencias; }
    public boolean isIncluyeMantenimiento() { return incluyeMantenimiento; }
    public boolean isIncluyeHistorial() { return incluyeHistorial; }
    public boolean isIncluyeAlertasViales() { return incluyeAlertasViales; }
    public boolean isPrioridadTecnico() { return prioridadTecnico; }
}
