package co.udea.motoassist.servicios;

import co.udea.motoassist.dominio.*;
import co.udea.motoassist.accesodatos.*;
import co.udea.motoassist.presentacion.dto.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Value;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

/** Fabricacion pura: aplica la regla de restriccion del dia al ultimo digito de la placa. */
@org.springframework.stereotype.Component
public class CalculadorPicoPlaca {
    public boolean estaRestringida(String placa, ReglaPicoPlaca regla) {
        if (placa == null || regla == null || regla.getDigitos().isBlank()) return false;
        char ultimoDigito = 0;
        for (int i = placa.length() - 1; i >= 0; i--) {
            if (Character.isDigit(placa.charAt(i))) {
                ultimoDigito = placa.charAt(i);
                break;
            }
        }
        if (ultimoDigito == 0) return false;
        for (String digito : regla.getDigitos().split(",")) {
            if (!digito.isBlank() && digito.trim().charAt(0) == ultimoDigito) return true;
        }
        return false;
    }
}
