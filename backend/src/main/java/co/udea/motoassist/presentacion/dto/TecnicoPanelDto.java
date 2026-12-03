package co.udea.motoassist.presentacion.dto;

import java.util.List;

public record TecnicoPanelDto(String name, String email, String phone, List<String> specialties, String coverageZone,
                              boolean enabled, boolean available, SolicitudTecnicoDto incoming,
                              SolicitudTecnicoDto active, List<String> notifications) { }
