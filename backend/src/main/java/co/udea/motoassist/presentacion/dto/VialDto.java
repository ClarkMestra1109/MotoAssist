package co.udea.motoassist.presentacion.dto;

import java.util.List;

public record VialDto(List<PicoPlacaDto> picoPlaca, List<NovedadVialDto> news) { }
