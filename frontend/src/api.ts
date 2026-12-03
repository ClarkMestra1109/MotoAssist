// Cliente de la API de MotoAssist. Todas las respuestas usan la misma forma que ya consumía la interfaz.

export const API_URL: string = (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:8080"

export type ApiRole = "CONDUCTOR" | "TECNICO" | "TALLER"

export interface Sesion {
  token: string
  role: ApiRole
  name: string
  email: string
}

export interface VehiculoDto {
  id: number
  plate: string
  brand: string
  model: string
  mileage: number
}

export interface AlertaMantenimientoDto {
  id: number
  vehicleId: number
  title: string
  triggerKm?: number | null
  triggerDate?: string | null
}

export interface RegistroHistorialDto {
  id: number
  title: string
  vehicle: string
  location: string
  status: "Finalizado" | "Cancelado"
  date: string
}

export type EstadoSolicitudVisible = "searching" | "assigned" | "en_route" | "arrived" | "finished" | "cancelled"

export interface SolicitudDto {
  id: number
  type: string
  location: string
  status: EstadoSolicitudVisible
  technician?: string | null
  createdAt: string
  etaMinutes: number
  etaInitial?: number | null
  searchStage: "nearby" | "expanded" | "assigned"
}

export interface CuentaConductorDto {
  name: string
  email: string
  vehicles: VehiculoDto[]
  activePlanId: "basic" | "plus" | "premium" | null
  cancelAtPeriodEnd: boolean
  renewalDate: string
  history: RegistroHistorialDto[]
  maintenanceAlerts: AlertaMantenimientoDto[]
  requests: SolicitudDto[]
  notifications: string[]
  usedAssistances: number
}

export interface SolicitudTecnicoDto {
  id: number
  type: string
  location: string
  status: EstadoSolicitudVisible
  ownerName: string
  distanceKm?: number | null
  etaMinutes: number
}

export interface TecnicoPanelDto {
  name: string
  email: string
  phone: string
  specialties: string[]
  coverageZone: string
  enabled: boolean
  available: boolean
  incoming: SolicitudTecnicoDto | null
  active: SolicitudTecnicoDto | null
  notifications: string[]
}

export interface TallerDto {
  name: string
  nit: string
  email: string
  address: string
  hours: string
  services: string[]
}

export interface ResultadoRegistro {
  status: "success" | "rejected"
  message: string
  session: Sesion | null
}

export interface ResultadoSuscripcion {
  status: "success" | "rejected"
  message: string
  account: CuentaConductorDto
}

export interface VialDto {
  picoPlaca: { vehicleId: number; plate: string; restricted: boolean; schedule: string }[]
  news: { id: number; title: string; description: string; zone: string; updated: string; severe: boolean }[]
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const CLAVE_SESION = "motoassist.sesion"
let sesion: Sesion | null = null

try {
  const guardada = sessionStorage.getItem(CLAVE_SESION)
  if (guardada) sesion = JSON.parse(guardada) as Sesion
} catch {
  sesion = null
}

export function obtenerSesion(): Sesion | null {
  return sesion
}

export function guardarSesion(nueva: Sesion | null) {
  sesion = nueva
  try {
    if (nueva) sessionStorage.setItem(CLAVE_SESION, JSON.stringify(nueva))
    else sessionStorage.removeItem(CLAVE_SESION)
  } catch {
    // El almacenamiento puede no estar disponible; la sesión sigue viva en memoria.
  }
}

async function solicitar<T>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  let respuesta: Response
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method: metodo,
      headers: {
        "Content-Type": "application/json",
        ...(sesion ? { Authorization: `Bearer ${sesion.token}` } : {}),
      },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    })
  } catch {
    throw new ApiError(0, "No pudimos conectar con el servidor. Verifica que el backend esté en ejecución.")
  }
  if (!respuesta.ok) {
    let mensaje = "Ocurrió un error inesperado. Intenta de nuevo."
    try {
      const datos = (await respuesta.json()) as { mensaje?: string }
      if (datos.mensaje) mensaje = datos.mensaje
    } catch {
      // La respuesta no tenía cuerpo JSON.
    }
    if (respuesta.status === 401 && sesion && ruta !== "/api/auth/login") {
      guardarSesion(null)
    }
    throw new ApiError(respuesta.status, mensaje)
  }
  const texto = await respuesta.text()
  return (texto ? JSON.parse(texto) : undefined) as T
}

export const api = {
  // HU-01, HU-09, HU-11: cuentas
  registrar: (datos: { name: string; email: string; password: string }) => solicitar<Sesion>("POST", "/api/auth/registro", datos),
  iniciarSesion: (datos: { email: string; password: string; role: string }) => solicitar<Sesion>("POST", "/api/auth/login", datos),
  correoDisponible: async (email: string) =>
    (await solicitar<{ available: boolean }>("GET", `/api/auth/correo-disponible?email=${encodeURIComponent(email)}`)).available,
  nitDisponible: async (nit: string) =>
    (await solicitar<{ available: boolean }>("GET", `/api/auth/nit-disponible?nit=${encodeURIComponent(nit)}`)).available,
  registrarTecnico: (datos: {
    name: string
    email: string
    password: string
    phone: string
    coverageZone: string
    specialties: string[]
    cardNumber: string
  }) => solicitar<ResultadoRegistro>("POST", "/api/auth/registro-tecnico", datos),
  registrarTaller: (datos: {
    name: string
    nit: string
    email: string
    password: string
    address: string
    hours: string
    services: string[]
    cardNumber: string
  }) => solicitar<ResultadoRegistro>("POST", "/api/auth/registro-taller", datos),

  // Conductor
  cuenta: () => solicitar<CuentaConductorDto>("GET", "/api/conductor/cuenta"),
  registrarVehiculo: (datos: { plate: string; brand: string; model: string; mileage: number }) =>
    solicitar<CuentaConductorDto>("POST", "/api/conductor/vehiculos", datos),
  contratarPlan: (planId: string, cardNumber: string) =>
    solicitar<ResultadoSuscripcion>("POST", "/api/conductor/suscripcion", { planId, cardNumber }),
  cambiarPlan: (planId: string) => solicitar<CuentaConductorDto>("PUT", "/api/conductor/suscripcion/plan", { planId }),
  cancelarSuscripcion: () => solicitar<CuentaConductorDto>("POST", "/api/conductor/suscripcion/cancelar"),
  solicitarAsistencia: (datos: { type: string; location: string }) =>
    solicitar<{ requestId: number; account: CuentaConductorDto }>("POST", "/api/conductor/asistencias", datos),
  cancelarAsistencia: (id: number) => solicitar<CuentaConductorDto>("POST", `/api/conductor/asistencias/${id}/cancelar`),
  crearAlerta: (datos: { vehicleId: number; title: string; triggerKm?: number; triggerDate?: string }) =>
    solicitar<CuentaConductorDto>("POST", "/api/conductor/mantenimiento/alertas", datos),
  registrarMantenimiento: (datos: { vehicleId: number; title: string; date: string; mileage: number }) =>
    solicitar<CuentaConductorDto>("POST", "/api/conductor/mantenimiento/registros", datos),
  vial: () => solicitar<VialDto>("GET", "/api/conductor/vial"),
  talleres: () => solicitar<TallerDto[]>("GET", "/api/conductor/talleres"),

  // Técnico
  panelTecnico: () => solicitar<TecnicoPanelDto>("GET", "/api/tecnico/panel"),
  disponibilidad: (available: boolean) => solicitar<TecnicoPanelDto>("PUT", "/api/tecnico/disponibilidad", { available }),
  aceptar: (id: number) => solicitar<TecnicoPanelDto>("POST", `/api/tecnico/solicitudes/${id}/aceptar`),
  rechazar: (id: number) => solicitar<TecnicoPanelDto>("POST", `/api/tecnico/solicitudes/${id}/rechazar`),
  finalizar: (id: number) => solicitar<TecnicoPanelDto>("POST", `/api/tecnico/solicitudes/${id}/finalizar`),

  // Taller
  perfilTaller: () => solicitar<TallerDto>("GET", "/api/taller/perfil"),
}
