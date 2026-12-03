package co.udea.motoassist.presentacion.dto;

import java.util.List;

public record TallerDto(String name, String nit, String email, String address, String hours, List<String> services) { }
