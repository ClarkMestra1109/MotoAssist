package co.udea.motoassist.presentacion.dto;

import jakarta.validation.constraints.*;
import java.util.List;

public record LoginRequest(@NotBlank String email, @NotBlank String password, String role) { }
