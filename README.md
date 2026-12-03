# MotoAssist & AutoCare

Plataforma web de asistencia en carretera y mantenimiento preventivo para motociclistas.
Proyecto de Análisis y Diseño de Sistemas 2 (UdeA). Implementa las 14 historias de usuario del documento de diseño
(release v1 y v2) con un backend Spring Boot, base de datos PostgreSQL y un front React.

```
motoassist/
├── backend/      Spring Boot 3.3 (Java 21) · monolito por capas: dominio, servicios, accesodatos, presentacion
├── frontend/     React 19 + Vite + Tailwind (el prototipo de Figma Make, ahora conectado a la API)
├── database/     Script para crear la base de datos
└── scripts/      Prueba de integración funcional (recorre las 14 HU)
```

## Requisitos

- Java 21 y Maven 3.9 o superior
- PostgreSQL 14 o superior (en local)
- Node.js 20 o superior

## Cómo ejecutarlo

### 1. Base de datos

```bash
psql -U postgres -f database/crear_base.sql
```

Si tu usuario o contraseña de PostgreSQL no son `postgres`/`postgres`, defínelos antes de arrancar el backend
(o edita `backend/src/main/resources/application.properties`):

```bash
# Linux / macOS
export DB_USER=postgres
export DB_PASSWORD=tu_contraseña

# Windows (PowerShell)
$env:DB_USER="postgres"
$env:DB_PASSWORD="tu_contraseña"
```

### 2. Backend (puerto 8080)

```bash
cd backend
mvn spring-boot:run
```

La primera vez crea las tablas y carga los datos iniciales. Para correr solo las pruebas unitarias: `mvn test`.

### 3. Frontend (puerto 5173)

```bash
cd frontend
npm install
npm run dev
```

Abre http://localhost:5173. Si el backend corre en otra dirección, crea `frontend/.env` con
`VITE_API_URL=http://localhost:8080`.

### 4. Prueba de integración funcional

Con el backend en ejecución:

```bash
node scripts/integracion.mjs
```

Recorre las 14 historias de usuario contra la API real (registro, planes, pagos aprobados y rechazados, asignación,
concurrencia entre técnicos, seguimiento, cancelación, mantenimiento, pico y placa, permisos por rol) y muestra
✓ o ✗ por cada verificación. Sirve como evidencia para las secciones 6.4 y 8.4 del documento.

## Cuentas de demostración

| Rol | Correo | Contraseña | Notas |
|---|---|---|---|
| Conductor | `demo@correo.com` | `Demo1234` | Plan Plus, una moto (KPV42F), historial y alertas |
| Técnico | `tecnico.demo@correo.com` | `Demo1234` | Zona Medellín, Envigado y Sabaneta |
| Taller | `taller.demo@correo.com` | `Demo1234` | MotoLab Envigado |

- **Tarjeta aprobada:** cualquier número de 12 o más dígitos. **Tarjeta rechazada:** un número que termine en `0000`.
- Cualquier cuenta nueva se puede registrar desde la aplicación.

### Probar el flujo completo con dos navegadores

1. Navegador A: inicia sesión como **técnico demo** y activa la disponibilidad.
2. Navegador B (o ventana privada): inicia sesión como **conductor demo**, elige una falla y pulsa *Solicitar ayuda*.
3. En A aparece la solicitud: acéptala. En B se ve el técnico asignado y el seguimiento con el tiempo estimado.
4. En A pulsa *Finalizar servicio*. En B la solicitud queda finalizada y el servicio aparece en el historial.

**Modo demostración:** si ningún técnico real acepta en 25 segundos, un técnico simulado ("Jorge A. Ramírez") atiende la
solicitud y la finaliza, para poder mostrar el flujo con una sola persona. Se desactiva con `app.demo.tecnico-simulado=false`.

## Historias de usuario y API

| HU | Funcionalidad | Endpoints principales |
|---|---|---|
| HU-01 | Registro e inicio de sesión | `POST /api/auth/registro`, `POST /api/auth/login` |
| HU-02 | Registro de vehículo | `POST /api/conductor/vehiculos`, `PUT /api/conductor/vehiculos/{id}/kilometraje` |
| HU-03 | Elegir y pagar un plan | `POST /api/conductor/suscripcion` |
| HU-04 | Cambiar o cancelar el plan | `PUT /api/conductor/suscripcion/plan`, `POST /api/conductor/suscripcion/cancelar` |
| HU-05 | Solicitar asistencia | `POST /api/conductor/asistencias` |
| HU-06 | Asignación del técnico más cercano | `POST /api/tecnico/solicitudes/{id}/aceptar` y proceso programado (amplía el radio) |
| HU-07 | Seguimiento del técnico | `GET /api/conductor/cuenta` (estado y tiempo estimado), `POST /api/tecnico/solicitudes/{id}/finalizar` |
| HU-08 | Cancelar solicitud | `POST /api/conductor/asistencias/{id}/cancelar` |
| HU-09 | Registro y suscripción del técnico | `POST /api/auth/registro-tecnico` |
| HU-10 | Disponibilidad y atención de solicitudes | `PUT /api/tecnico/disponibilidad`, `GET /api/tecnico/panel` |
| HU-11 | Registro del taller | `POST /api/auth/registro-taller`, `GET /api/conductor/talleres` |
| HU-12 | Alertas de mantenimiento | `POST /api/conductor/mantenimiento/alertas` |
| HU-13 | Historial de mantenimientos | `POST /api/conductor/mantenimiento/registros` |
| HU-14 | Pico y placa y novedades viales | `GET /api/conductor/vial` |

La autenticación usa JWT (`Authorization: Bearer <token>`). Las rutas `/api/conductor`, `/api/tecnico` y `/api/taller`
exigen el rol correspondiente.

## Cómo se corresponde con el diseño

- **Arquitectura:** monolito en capas (`dominio`, `servicios`, `accesodatos`, `presentacion`), como en el diagrama de despliegue.
- **Patrones GoF:** *State* (`EstadoSolicitud` y sus seis estados), *Strategy* (`EstrategiaAsignacion`: `PorCercania`,
  `PorPrioridadPlan`), *Observer* (`ObservadorSolicitud`: notificaciones, seguimiento e historial), *Facade*
  (`AsistenciaFacade`), *Factory* (`NotificacionFactory`) y *Adapter* (`PasarelaPagoAdapter`, `ServicioMapasAdapter`, `ViasAdapter`).
- **Pruebas unitarias:** `backend/src/test` implementa los casos PU-01 a PU-10 de la sección 7.3.

### Decisiones donde la implementación se separa del diagrama (actualizar el documento)

1. Se agregaron `AutenticacionService` y `VehiculoService`, que el diagrama no tenía (la validación de correo, placa y límite de
   vehículos no podía vivir en los controladores).
2. Los técnicos y talleres también son `Usuario` (con rol), para compartir el inicio de sesión. El identificador de cada
   entidad se llama `id`.
3. `IPasarelaPago.realizarPago` recibe además el número de tarjeta; este nunca se guarda (solo los últimos 4 dígitos).
4. `IServicioMapas` trabaja con coordenadas y se agregó `geocodificar`. La ampliación del radio de búsqueda (HU-06) vive en
   `AsignacionService.ampliarRadio`, ejecutada por `TareasProgramadas`.
5. El contador de asistencias del mes no es un campo: se calcula contando las solicitudes finalizadas dentro del periodo de la suscripción.
6. **Deuda técnica 2 resuelta:** la concurrencia entre técnicos se controla con bloqueo optimista (`@Version` en `SolicitudAsistencia`).
7. El pico y placa usa `CalculadorPicoPlaca` (fabricación pura) sobre reglas de ejemplo guardadas en la base de datos.

### Limitaciones conocidas

- El seguimiento se actualiza consultando el servidor cada 2 segundos, no con WebSocket (deuda técnica 3 del documento).
- Pagos, mapas y novedades viales son simulados detrás de sus interfaces (deudas técnicas 4, 5 y 6).
- Las reglas de pico y placa son datos de ejemplo, no las restricciones oficiales.
- El tiempo estimado de llegada es una simulación acelerada (configurable en `app.demo.segundos-por-minuto-eta`).

## Despliegue (secciones 6.1 y 6.2)

- **Backend (Render):** servicio web con `mvn -DskipTests package` y `java -jar target/motoassist-1.0.0.jar`.
  Variables: `DB_URL` (`jdbc:postgresql://host:5432/base`), `DB_USER`, `DB_PASSWORD`, `JWT_SECRET` (mínimo 32 caracteres)
  y `CORS_ORIGENES` (la URL del front).
- **Frontend (Vercel):** `npm run build`, con la variable `VITE_API_URL` apuntando al backend.

## Solución de problemas

- `password authentication failed`: define `DB_USER` y `DB_PASSWORD` (ver arriba).
- `database "motoassist" does not exist`: ejecuta `database/crear_base.sql`.
- El front dice *No pudimos conectar con el servidor*: el backend no está corriendo o `VITE_API_URL` es incorrecta.
- Error de CORS en el navegador: agrega la URL del front a `CORS_ORIGENES` (por defecto permite `localhost:5173` y `4173`).
- Si `mvn package` falla por las pruebas, puedes omitirlas con `-DskipTests` y avisarnos el error.
