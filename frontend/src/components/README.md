# Sistema de diseño MotoAssist & AutoCare

Base visual tomada del frame de referencia: interfaz oscura, tipografía condensada para títulos,
acento naranja para acciones y alertas viales, rojo reservado para emergencias y superficies con
bordes discretos.

## Fundamentos

- **Tipografía:** Barlow Condensed para títulos y cifras; Inter para interfaz y lectura.
- **Color:** usar los tokens semánticos de `src/index.css` (`ground`, `surface`, `alert`,
  `emergency`, `success`, `text`, `muted`). No usar colores nuevos por pantalla.
- **Forma:** tarjetas y acciones usan esquinas amplias; controles táctiles tienen una altura mínima
  de 44 px.
- **Movimiento:** transiciones breves. Las animaciones se desactivan automáticamente si el sistema
  solicita movimiento reducido.
- **Accesibilidad:** foco naranja visible, etiquetas explícitas, errores asociados al campo y
  navegación con estado actual.

## Componentes base

`src/components/ui.tsx` exporta:

- `Button`: variantes `primary`, `secondary`, `emergency` y `ghost`, con estado de carga.
- `Input`: etiqueta, ayuda y error accesible.
- `Card`: superficie estándar e interacción opcional.
- `Alert`: tonos informativo, advertencia, error y éxito.
- `Modal`: diálogo responsive con cierre por botón o fondo.
- `BottomNavigation`: navegación principal mobile-first.
- `Spinner` y `StateMessage`: estados de carga, vacío y error.

Las nuevas historias deben componer estos componentes antes de crear variantes locales.
