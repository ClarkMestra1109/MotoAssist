package co.udea.motoassist.presentacion.dto;



public record SolicitudDto(Long id, String type, String location, String status, String technician,
                           String createdAt, Integer etaMinutes, Integer etaInitial, String searchStage) { }
