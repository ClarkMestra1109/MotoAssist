package co.udea.motoassist.presentacion.dto;



public record AlertaMantenimientoDto(Long id, Long vehicleId, String title, Integer triggerKm, String triggerDate) { }
