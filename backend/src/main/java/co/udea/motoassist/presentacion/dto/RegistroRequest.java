package co.udea.motoassist.presentacion.dto;

import jakarta.validation.constraints.*;
import java.util.List;

public record RegistroRequest(
        @NotBlank String name,
        @NotBlank @Email String email,
        @NotBlank @Size(min = 8) String password) { }
