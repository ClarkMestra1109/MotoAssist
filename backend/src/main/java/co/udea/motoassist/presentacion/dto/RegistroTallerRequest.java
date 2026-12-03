package co.udea.motoassist.presentacion.dto;

import jakarta.validation.constraints.*;
import java.util.List;

public record RegistroTallerRequest(
        @NotBlank String name,
        @NotBlank String nit,
        @NotBlank @Email String email,
        @NotBlank @Size(min = 8) String password,
        @NotBlank String address,
        @NotBlank String hours,
        @NotEmpty List<String> services,
        @NotBlank String cardNumber) { }
