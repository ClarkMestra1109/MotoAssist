package co.udea.motoassist.presentacion.dto;

import jakarta.validation.constraints.*;
import java.util.List;

public record RegistroTecnicoRequest(
        @NotBlank String name,
        @NotBlank @Email String email,
        @NotBlank @Size(min = 8) String password,
        @NotBlank String phone,
        @NotBlank String coverageZone,
        @NotEmpty List<String> specialties,
        @NotBlank String cardNumber) { }
