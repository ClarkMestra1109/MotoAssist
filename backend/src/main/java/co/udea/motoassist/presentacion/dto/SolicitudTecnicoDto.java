package co.udea.motoassist.presentacion.dto;



public record SolicitudTecnicoDto(Long id, String type, String location, String status, String ownerName,
                                  Double distanceKm, Integer etaMinutes) { }
