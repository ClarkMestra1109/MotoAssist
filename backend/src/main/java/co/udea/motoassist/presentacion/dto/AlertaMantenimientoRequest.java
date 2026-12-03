package co.udea.motoassist.presentacion.dto;



public record AlertaMantenimientoRequest(Long vehicleId, String title, Integer triggerKm, String triggerDate) { }
