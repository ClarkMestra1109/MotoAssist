package co.udea.motoassist.dominio;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Registro de un cobro. Nunca se guarda el numero de la tarjeta, solo sus ultimos cuatro digitos. */
@Entity
@Table(name = "pago")
public class RegistroPago {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;

    @Column(nullable = false)
    private String concepto;

    @Column(nullable = false)
    private BigDecimal valor;

    @Column(nullable = false)
    private String referencia;

    @Column(nullable = false)
    private boolean aprobado;

    private String ultimosCuatro;

    @Column(nullable = false)
    private LocalDateTime fecha;

    protected RegistroPago() { }

    public RegistroPago(Usuario usuario, String concepto, BigDecimal valor, String referencia, boolean aprobado,
                        String ultimosCuatro) {
        this.usuario = usuario;
        this.concepto = concepto;
        this.valor = valor;
        this.referencia = referencia;
        this.aprobado = aprobado;
        this.ultimosCuatro = ultimosCuatro;
        this.fecha = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public boolean isAprobado() { return aprobado; }
    public String getUltimosCuatro() { return ultimosCuatro; }
    public String getReferencia() { return referencia; }
}
