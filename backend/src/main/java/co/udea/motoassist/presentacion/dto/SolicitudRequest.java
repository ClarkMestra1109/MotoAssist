package co.udea.motoassist.presentacion.dto;



public record SolicitudRequest(String type, String location, Double latitude, Double longitude, Long vehicleId) { }
