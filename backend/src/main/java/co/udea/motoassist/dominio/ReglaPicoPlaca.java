package co.udea.motoassist.dominio;

import jakarta.persistence.*;

/** Restriccion de circulacion por dia. Son datos de ejemplo (deuda tecnica 6 del documento). */
@Entity
@Table(name = "regla_pico_placa")
public class ReglaPicoPlaca {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** 1 = lunes ... 7 = domingo. */
    @Column(nullable = false, unique = true)
    private int diaSemana;

    /** Digitos restringidos separados por coma, por ejemplo "1,2". Vacio si no hay restriccion. */
    @Column(nullable = false)
    private String digitos;

    @Column(nullable = false)
    private String horario;

    protected ReglaPicoPlaca() { }

    public ReglaPicoPlaca(int diaSemana, String digitos, String horario) {
        this.diaSemana = diaSemana;
        this.digitos = digitos;
        this.horario = horario;
    }

    public int getDiaSemana() { return diaSemana; }
    public String getDigitos() { return digitos; }
    public String getHorario() { return horario; }
}
