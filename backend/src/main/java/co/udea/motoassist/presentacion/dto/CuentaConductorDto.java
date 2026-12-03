package co.udea.motoassist.presentacion.dto;

import java.util.List;

public record CuentaConductorDto(String name, String email, List<VehiculoDto> vehicles, String activePlanId,
                                 boolean cancelAtPeriodEnd, String renewalDate, List<RegistroHistorialDto> history,
                                 List<AlertaMantenimientoDto> maintenanceAlerts, List<SolicitudDto> requests,
                                 List<String> notifications, int usedAssistances) { }
