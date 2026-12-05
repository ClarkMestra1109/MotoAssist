import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react"
import {
  Alert,
  BottomNavigation,
  Button,
  Card,
  Input,
  Modal,
  StateMessage,
} from "./components/ui"
import {
  api,
  ApiError,
  guardarSesion,
  obtenerSesion,
  type AlertaMantenimientoDto,
  type CuentaConductorDto,
  type EstadoSolicitudVisible,
  type RegistroHistorialDto,
  type Sesion,
  type SolicitudDto,
  type SolicitudTecnicoDto,
  type TallerDto,
  type TecnicoPanelDto,
  type VehiculoDto,
  type VialDto,
} from "./api"

type Screen = "welcome" | "register" | "login" | "dashboard" | "vehicles" | "vehicle-form" | "plans" | "checkout" | "payment-result" | "subscription" | "history" | "maintenance-alerts" | "maintenance-alert-form" | "maintenance-form" | "pico-y-placa" | "assistance" | "searching" | "tracking" | "technician-register" | "technician-checkout" | "technician-result" | "technician-dashboard" | "workshop-register" | "workshop-checkout" | "workshop-result" | "workshop-dashboard" | "workshops" | "workshop-detail" | "story-index"

type Role = "Conductor" | "Técnico" | "Taller"
type PlanId = "basic" | "plus" | "premium"
type FeatureId = "maintenance" | "history" | "pico"

type Vehicle = VehiculoDto
type MaintenanceAlert = AlertaMantenimientoDto
type UserAccount = CuentaConductorDto
type AssistanceStatus = EstadoSolicitudVisible
type AssistanceRequest = SolicitudDto
type ServiceRecord = RegistroHistorialDto

interface TechnicianAccount {
  name: string
  email: string
  password: string
  phone: string
  specialties: string[]
  coverageZone: string
  enabled: boolean
  available: boolean
  activeRequestId: number | null
  rejectedRequestIds: number[]
}

interface TechnicianDraft {
  name: string
  email: string
  password: string
  phone: string
  specialties: string[]
  coverageZone: string
}

interface WorkshopAccount {
  name: string
  nit: string
  email: string
  password: string
  address: string
  hours: string
  services: string[]
  enabled: boolean
}

type WorkshopDraft = Omit<WorkshopAccount, "enabled">

interface Plan {
  id: PlanId
  name: string
  price: number
  vehicles: number
  assistances: string
  assistanceLimit: number | null
  description: string
  features: Record<FeatureId, boolean>
  featured?: boolean
}

const PLANS: Plan[] = [
  {
    id: "basic",
    name: "Básico",
    price: 19900,
    vehicles: 1,
    assistances: "1 al mes",
    assistanceLimit: 1,
    description: "Protección esencial para tu moto principal.",
    features: { maintenance: true, history: false, pico: true },
  },
  {
    id: "plus",
    name: "Plus",
    price: 39900,
    vehicles: 2,
    assistances: "3 al mes",
    assistanceLimit: 3,
    description: "Más cobertura para quienes ruedan todos los días.",
    features: { maintenance: true, history: true, pico: true },
    featured: true,
  },
  {
    id: "premium",
    name: "Premium",
    price: 69900,
    vehicles: 5,
    assistances: "Ilimitadas",
    assistanceLimit: null,
    description: "Cobertura total para ti y todas tus motos.",
    features: { maintenance: true, history: true, pico: true },
  },
]

const FEATURE_LABELS: Record<FeatureId, string> = {
  maintenance: "Alertas de mantenimiento",
  history: "Historial de servicios",
  pico: "Alertas de pico y placa",
}

const FAILURE_TYPES = [
  {
    id: "Pinchazo",
    label: "Pinchazo",
    detail: "Llanta desinflada o perforada",
    icon: "bike" as const,
  },
  {
    id: "Guaya rota",
    label: "Guaya rota",
    detail: "Acelerador, clutch o freno",
    icon: "warning" as const,
  },
  {
    id: "Falta de combustible",
    label: "Sin combustible",
    detail: "Envío de combustible de emergencia",
    icon: "card" as const,
  },
  {
    id: "Falla mecánica",
    label: "Falla mecánica",
    detail: "La moto no enciende o perdió potencia",
    icon: "spark" as const,
  },
]

const ASSIGNED_TECHNICIAN = {
  name: "Jorge A. Ramírez",
  specialty: "Mecánica y asistencia vial",
  rating: "4,9",
}

const TECHNICIAN_SPECIALTIES = [
  "Llantas y pinchazos",
  "Electricidad",
  "Mecánica general",
  "Guayas y controles",
  "Combustible",
]

const TECHNICIAN_MONTHLY_FEE = 29900

const WORKSHOP_SERVICES = [
  "Mantenimiento preventivo",
  "Cambio de aceite",
  "Llantas",
  "Frenos",
  "Electricidad",
  "Mecánica general",
]

const WORKSHOP_MONTHLY_FEE = 49900

const DEMO_EMAIL = "demo@correo.com"
const DEMO_PASSWORD = "Demo1234"
const DOCUMENTATION_TECHNICIAN_EMAIL = "tecnico.demo@correo.com"
const DOCUMENTATION_WORKSHOP_EMAIL = "taller.demo@correo.com"

const USER_STORIES = [
  { id: "HU-01", name: "Registro e inicio de sesión", actor: "Conductor, Técnico y Taller", release: "v1" },
  { id: "HU-02", name: "Registro de vehículo", actor: "Conductor", release: "v1" },
  { id: "HU-03", name: "Elegir y pagar un plan de suscripción", actor: "Conductor", release: "v1" },
  { id: "HU-04", name: "Gestionar plan de suscripción", actor: "Conductor", release: "v2" },
  { id: "HU-05", name: "Solicitar asistencia", actor: "Conductor", release: "v1" },
  { id: "HU-06", name: "Asignación del técnico más cercano", actor: "Conductor", release: "v1" },
  { id: "HU-07", name: "Seguimiento del técnico", actor: "Conductor", release: "v2" },
  { id: "HU-08", name: "Cancelar solicitud de asistencia", actor: "Conductor", release: "v2" },
  { id: "HU-09", name: "Registro y suscripción del técnico", actor: "Técnico", release: "v1" },
  { id: "HU-10", name: "Gestionar disponibilidad y atender solicitudes", actor: "Técnico", release: "v1" },
  { id: "HU-11", name: "Registro del taller", actor: "Taller", release: "v1" },
  { id: "HU-12", name: "Alertas de mantenimiento por kilometraje o tiempo", actor: "Conductor", release: "v2" },
  { id: "HU-13", name: "Historial de mantenimientos", actor: "Conductor", release: "v2" },
  { id: "HU-14", name: "Consultar pico y placa y novedades viales", actor: "Conductor", release: "v2" },
] as const

type StoryId = (typeof USER_STORIES)[number]["id"]

const STORY_BY_ID = Object.fromEntries(
  USER_STORIES.map((story) => [story.id, story]),
) as Record<StoryId, (typeof USER_STORIES)[number]>

const SCREEN_STORY: Record<Screen, StoryId> = {
  welcome: "HU-01",
  register: "HU-01",
  login: "HU-01",
  dashboard: "HU-05",
  vehicles: "HU-02",
  "vehicle-form": "HU-02",
  plans: "HU-03",
  checkout: "HU-03",
  "payment-result": "HU-03",
  subscription: "HU-04",
  assistance: "HU-05",
  searching: "HU-06",
  tracking: "HU-07",
  "technician-register": "HU-09",
  "technician-checkout": "HU-09",
  "technician-result": "HU-09",
  "technician-dashboard": "HU-10",
  "workshop-register": "HU-11",
  "workshop-checkout": "HU-11",
  "workshop-result": "HU-11",
  "workshop-dashboard": "HU-11",
  workshops: "HU-11",
  "workshop-detail": "HU-11",
  "maintenance-alerts": "HU-12",
  "maintenance-alert-form": "HU-12",
  history: "HU-13",
  "maintenance-form": "HU-13",
  "pico-y-placa": "HU-14",
  "story-index": "HU-01",
}

const STORY_TARGETS: Record<StoryId, Array<{ label: string; screen: Screen }>> = {
  "HU-01": [
    { label: "Bienvenida", screen: "welcome" },
    { label: "Registro", screen: "register" },
    { label: "Inicio de sesión", screen: "login" },
  ],
  "HU-02": [
    { label: "Mis vehículos", screen: "vehicles" },
    { label: "Registrar vehículo", screen: "vehicle-form" },
  ],
  "HU-03": [
    { label: "Planes", screen: "plans" },
    { label: "Pago", screen: "checkout" },
    { label: "Pago exitoso", screen: "payment-result" },
    { label: "Pago rechazado", screen: "payment-result" },
  ],
  "HU-04": [
    { label: "Mi suscripción", screen: "subscription" },
    { label: "Cambiar plan", screen: "plans" },
    { label: "Cancelar plan", screen: "subscription" },
  ],
  "HU-05": [{ label: "Solicitar asistencia", screen: "assistance" }],
  "HU-06": [
    { label: "Buscando técnico", screen: "searching" },
    { label: "Técnico asignado", screen: "searching" },
  ],
  "HU-07": [
    { label: "Técnico en camino", screen: "tracking" },
    { label: "Servicio finalizado", screen: "tracking" },
  ],
  "HU-08": [
    { label: "Cancelar durante búsqueda", screen: "searching" },
    { label: "Cancelar con técnico asignado", screen: "tracking" },
  ],
  "HU-09": [
    { label: "Registro", screen: "technician-register" },
    { label: "Suscripción", screen: "technician-checkout" },
    { label: "Pago exitoso", screen: "technician-result" },
    { label: "Pago rechazado", screen: "technician-result" },
  ],
  "HU-10": [{ label: "Panel del técnico", screen: "technician-dashboard" }],
  "HU-11": [
    { label: "Registro", screen: "workshop-register" },
    { label: "Suscripción", screen: "workshop-checkout" },
    { label: "Pago exitoso", screen: "workshop-result" },
    { label: "Pago rechazado", screen: "workshop-result" },
    { label: "Perfil del taller", screen: "workshop-dashboard" },
    { label: "Directorio", screen: "workshops" },
  ],
  "HU-12": [
    { label: "Alertas", screen: "maintenance-alerts" },
    { label: "Nueva alerta", screen: "maintenance-alert-form" },
  ],
  "HU-13": [
    { label: "Historial", screen: "history" },
    { label: "Registrar mantenimiento", screen: "maintenance-form" },
  ],
  "HU-14": [{ label: "Pico y placa y novedades", screen: "pico-y-placa" }],
}

const formatCop = (value: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value)

function Icon({
  name,
  className = "size-5",
}: {
  name: "home" | "bike" | "user" | "arrow" | "check" | "lock" | "card" | "spark" | "warning"
  className?: string
}) {
  const paths = {
    home: (
      <path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-8.5Z" />
    ),
    bike: (
      <>
        <circle cx="6" cy="17" r="3.5" />
        <circle cx="18" cy="17" r="3.5" />
        <path d="m6 17 4-7h4l4 7M8.5 13h7M11 10 9.5 7H7" />
      </>
    ),
    user: (
      <path d="M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z" />
    ),
    arrow: <path d="m9 18 6-6-6-6" />,
    check: <path d="m5 12 4 4L19 6" />,
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),
    card: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 10h18M7 15h3" />
      </>
    ),
    spark: (
      <path d="m12 3 1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5L12 3ZM19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z" />
    ),
    warning: (
      <>
        <path d="M10.3 4.4 2.7 18a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 4.4a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9v4M12 17h.01" />
      </>
    ),
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <div className="grid size-11 place-items-center rounded-xl bg-alert text-white shadow-lg shadow-alert/20">
        <Icon name="bike" className="size-7" />
      </div>
      <div>
        <p className="font-display text-2xl font-extrabold uppercase leading-none tracking-wide text-text">
          MotoAssist
        </p>
        <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-alert">
          & AutoCare
        </p>
      </div>
    </div>
  )
}

function ScreenHeader({
  story,
  title,
  description,
  onBack,
}: {
  story: string
  title: string
  description?: string
  onBack?: () => void
}) {
  return (
    <div className="mb-6">
      {onBack && (
        <Button
          variant="ghost"
          onClick={onBack}
          className="-ml-3 mb-3 px-3"
          aria-label="Volver"
        >
          <span className="flex items-center gap-1">
            <Icon name="arrow" className="size-4 rotate-180" />
            Volver
          </span>
        </Button>
      )}
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-alert">
        {story}
      </p>
      <p className="font-display text-4xl font-extrabold uppercase leading-none tracking-wide text-text">
        {title}
      </p>
      {description && (
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
          {description}
        </p>
      )}
    </div>
  )
}

function FieldError({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-emergency/40 bg-emergency-dim px-4 py-3 text-sm text-red-200"
    >
      {children}
    </div>
  )
}

function SimulatedMap({
  showTechnician = false,
  eta = 6,
  total = 6,
}: {
  showTechnician?: boolean
  eta?: number
  total?: number
}) {
  const progress = Math.max(0, Math.min(1, (total - eta) / total))
  return (
    <div className="relative h-60 overflow-hidden rounded-2xl border border-border bg-[#101A22]">
      <svg
        viewBox="0 0 400 240"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <rect width="400" height="240" fill="#101A22" />
        <path
          d="M-20 170C70 130 120 195 210 150S340 95 430 125"
          stroke="#273B49"
          strokeWidth="30"
          fill="none"
        />
        <path
          d="M-20 170C70 130 120 195 210 150S340 95 430 125"
          stroke="#354D5D"
          strokeWidth="2"
          strokeDasharray="10 9"
          fill="none"
        />
        <path
          d="M85-20c25 70-20 120 5 280M310-20c-20 70 18 150-10 280"
          stroke="#213440"
          strokeWidth="18"
          fill="none"
        />
        <path
          d="M85-20c25 70-20 120 5 280M310-20c-20 70 18 150-10 280"
          stroke="#354D5D"
          strokeWidth="2"
          strokeDasharray="8 10"
          fill="none"
        />
        <rect x="120" y="32" width="65" height="50" rx="8" fill="#172833" />
        <rect x="205" y="22" width="72" height="58" rx="8" fill="#172833" />
        <rect x="125" y="180" width="78" height="42" rx="8" fill="#172833" />
        <rect x="225" y="172" width="58" height="48" rx="8" fill="#172833" />
      </svg>
      <div className="absolute bottom-[22%] left-[54%] grid size-8 -translate-x-1/2 place-items-center rounded-full border-4 border-white bg-emergency shadow-lg shadow-black/50">
        <span className="sr-only">Tu ubicación</span>
      </div>
      {showTechnician && (
        <div
          className="absolute grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-ground bg-alert text-white shadow-lg shadow-black/50 transition-all duration-1000"
          style={{
            left: `${20 + progress * 31}%`,
            top: `${27 + progress * 42}%`,
          }}
        >
          <Icon name="bike" className="size-5" />
          <span className="sr-only">Ubicación del técnico</span>
        </div>
      )}
      <div className="absolute bottom-3 left-3 rounded-lg border border-white/10 bg-ground/90 px-3 py-2 backdrop-blur">
        <p className="text-[10px] uppercase tracking-widest text-muted">
          Ubicación detectada
        </p>
        <p className="mt-0.5 text-xs font-semibold text-text">
          El Poblado, Medellín
        </p>
      </div>
    </div>
  )
}

function toWorkshopAccount(taller: TallerDto): WorkshopAccount {
  return {
    name: taller.name,
    nit: taller.nit,
    email: taller.email,
    password: "",
    address: taller.address,
    hours: taller.hours,
    services: taller.services,
    enabled: true,
  }
}

function technicianRequestToRequest(solicitud: SolicitudTecnicoDto): AssistanceRequest {
  return {
    id: solicitud.id,
    type: solicitud.type,
    location: solicitud.location,
    status: solicitud.status,
    technician: null,
    createdAt: "",
    etaMinutes: solicitud.etaMinutes,
    etaInitial: null,
    searchStage: "nearby",
  }
}

export default function AccountApp() {
  const [screen, setScreen] = useState<Screen>("welcome")
  const [selectedRole, setSelectedRole] = useState<Role>("Conductor")
  const [session, setSession] = useState<Sesion | null>(() => obtenerSesion())
  const [account, setAccount] = useState<CuentaConductorDto | null>(null)
  const [technicianPanel, setTechnicianPanel] = useState<TecnicoPanelDto | null>(null)
  const [workshopProfile, setWorkshopProfile] = useState<TallerDto | null>(null)
  const [workshopDirectory, setWorkshopDirectory] = useState<TallerDto[]>([])
  const [vial, setVial] = useState<VialDto | null>(null)
  const [vialError, setVialError] = useState("")
  const [busy, setBusy] = useState(false)
  const [assistanceError, setAssistanceError] = useState("")
  const [selectedPlanId, setSelectedPlanId] = useState<PlanId>("plus")
  const [registerError, setRegisterError] = useState("")
  const [loginError, setLoginError] = useState("")
  const [loginEmail, setLoginEmail] = useState("")
  const [loginPassword, setLoginPassword] = useState("")
  const [vehicleError, setVehicleError] = useState("")
  const [paymentStatus, setPaymentStatus] = useState<"success" | "rejected">(
    "success",
  )
  const [lockedFeature, setLockedFeature] = useState<FeatureId | null>(null)
  const [changeTarget, setChangeTarget] = useState<PlanId | null>(null)
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [planChangeNotice, setPlanChangeNotice] = useState<{
    tone: "success" | "warning"
    text: string
  } | null>(null)
  const [selectedFailure, setSelectedFailure] = useState("")
  const [locationAvailable, setLocationAvailable] = useState(true)
  const [manualLocation, setManualLocation] = useState("")
  const [searchStage, setSearchStage] =
    useState<"nearby" | "expanded" | "assigned">("nearby")
  const [activeRequestId, setActiveRequestId] = useState<number | null>(null)
  const [serviceStatus, setServiceStatus] =
    useState<AssistanceStatus>("searching")
  const [eta, setEta] = useState(6)
  const [showAssistanceCancel, setShowAssistanceCancel] = useState(false)
  const [flashMessage, setFlashMessage] = useState("")
  const [technicianDraft, setTechnicianDraft] = useState<TechnicianDraft>({
    name: "",
    email: "",
    password: "",
    phone: "",
    specialties: [],
    coverageZone: "",
  })
  const [technicianErrors, setTechnicianErrors] =
    useState<Partial<Record<keyof TechnicianDraft, string>>>({})
  const [technicianPaymentStatus, setTechnicianPaymentStatus] =
    useState<"success" | "rejected">("success")
  const [technicianMessage, setTechnicianMessage] = useState("")
  const [workshopDraft, setWorkshopDraft] = useState<WorkshopDraft>({
    name: "",
    nit: "",
    email: "",
    password: "",
    address: "",
    hours: "",
    services: [],
  })
  const [workshopErrors, setWorkshopErrors] =
    useState<Partial<Record<keyof WorkshopDraft | "location", string>>>({})
  const [workshopLocationConfirmed, setWorkshopLocationConfirmed] =
    useState(false)
  const [workshopPaymentStatus, setWorkshopPaymentStatus] =
    useState<"success" | "rejected">("success")
  const [selectedWorkshopNit, setSelectedWorkshopNit] = useState<string | null>(
    null,
  )
  const [documentationMode, setDocumentationMode] = useState(false)
  const [showDemoMenu, setShowDemoMenu] = useState(false)

  // --- Datos que antes vivían en memoria y ahora vienen de la API ---
  const currentUser: UserAccount | null = account
  const currentTechnician: TechnicianAccount | null = technicianPanel
    ? {
        name: technicianPanel.name,
        email: technicianPanel.email,
        password: "",
        phone: technicianPanel.phone,
        specialties: technicianPanel.specialties,
        coverageZone: technicianPanel.coverageZone,
        enabled: technicianPanel.enabled,
        available: technicianPanel.available,
        activeRequestId: technicianPanel.active?.id ?? null,
        rejectedRequestIds: [],
      }
    : null
  const currentWorkshop: WorkshopAccount | null = workshopProfile
    ? toWorkshopAccount(workshopProfile)
    : null
  const visibleWorkshops = workshopDirectory.map(toWorkshopAccount)
  const selectedWorkshop =
    visibleWorkshops.find((workshop) => workshop.nit === selectedWorkshopNit) ??
    null
  const userName = currentUser?.name ?? ""
  const vehicles = currentUser?.vehicles ?? []
  const activePlanId = currentUser?.activePlanId ?? null
  const cancelAtPeriodEnd = currentUser?.cancelAtPeriodEnd ?? false
  const activePlan = PLANS.find((plan) => plan.id === activePlanId) ?? null
  const selectedPlan =
    PLANS.find((plan) => plan.id === selectedPlanId) ?? PLANS[1]
  const changeTargetPlan = PLANS.find((plan) => plan.id === changeTarget) ?? null
  const changeCharge =
    changeTargetPlan && activePlan
      ? Math.max(0, changeTargetPlan.price - activePlan.price)
      : 0
  const isAuthenticated = Boolean(currentUser)
  const renewalDate = currentUser?.renewalDate || "—"
  const usedAssistances = currentUser?.usedAssistances ?? 0
  const assistanceLimitReached = Boolean(
    activePlan?.assistanceLimit !== null &&
      activePlan?.assistanceLimit !== undefined &&
      usedAssistances >= activePlan.assistanceLimit,
  )
  const activeRequest =
    currentUser?.requests.find((request) => request.id === activeRequestId) ??
    null
  const etaTotal =
    activeRequest?.etaInitial && activeRequest.etaInitial > 0
      ? activeRequest.etaInitial
      : 6
  const assignedTechnicianName =
    activeRequest?.technician ?? ASSIGNED_TECHNICIAN.name
  const assignedTechnicianInitials = assignedTechnicianName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
  const incomingRequest = technicianPanel?.incoming
    ? {
        ownerEmail: technicianPanel.incoming.ownerName,
        request: technicianRequestToRequest(technicianPanel.incoming),
      }
    : null
  const technicianActiveRequest = technicianPanel?.active
    ? {
        ownerEmail: technicianPanel.active.ownerName,
        request: technicianRequestToRequest(technicianPanel.active),
      }
    : null

  const navigationId = useMemo(() => {
    if (screen === "vehicles" || screen === "vehicle-form") return "vehicles"
    if (
      screen === "plans" ||
      screen === "checkout" ||
      screen === "payment-result" ||
      screen === "subscription" ||
      screen === "history"
    )
      return "account"
    return "home"
  }, [screen])

  const currentStory = STORY_BY_ID[
    showAssistanceCancel
      ? "HU-08"
      : screen === "login" && selectedRole === "Técnico"
        ? "HU-09"
        : screen === "login" && selectedRole === "Taller"
          ? "HU-11"
          : SCREEN_STORY[screen]
  ]

  // --- Utilidades ---
  function describeError(error: unknown) {
    return error instanceof ApiError
      ? error.message
      : "Ocurrió un error inesperado. Intenta de nuevo."
  }

  function clearSession() {
    guardarSesion(null)
    setSession(null)
    setAccount(null)
    setTechnicianPanel(null)
    setWorkshopProfile(null)
  }

  function openConductorHome(data: CuentaConductorDto) {
    const openRequest = [...data.requests]
      .reverse()
      .find((request) =>
        ["searching", "assigned", "en_route", "arrived"].includes(
          request.status,
        ),
      )
    if (openRequest) {
      setActiveRequestId(openRequest.id)
      setSelectedFailure(openRequest.type)
      setScreen(openRequest.status === "searching" ? "searching" : "tracking")
      return
    }
    setScreen("dashboard")
  }

  async function completeLogin(role: Role, email: string, password: string) {
    const newSession = await api.iniciarSesion({ email, password, role })
    guardarSesion(newSession)
    setSession(newSession)
    if (newSession.role === "CONDUCTOR") {
      const data = await api.cuenta()
      setTechnicianPanel(null)
      setWorkshopProfile(null)
      setAccount(data)
      openConductorHome(data)
    } else if (newSession.role === "TECNICO") {
      const panel = await api.panelTecnico()
      setAccount(null)
      setWorkshopProfile(null)
      setTechnicianPanel(panel)
      setScreen("technician-dashboard")
    } else {
      const profile = await api.perfilTaller()
      setAccount(null)
      setTechnicianPanel(null)
      setWorkshopProfile(profile)
      setScreen("workshop-dashboard")
    }
  }

  // --- Restaurar la sesión al recargar la página ---
  useEffect(() => {
    const stored = obtenerSesion()
    if (!stored) return
    let cancelled = false
    void (async () => {
      try {
        if (stored.role === "CONDUCTOR") {
          const data = await api.cuenta()
          if (cancelled) return
          setSelectedRole("Conductor")
          setAccount(data)
          openConductorHome(data)
        } else if (stored.role === "TECNICO") {
          const panel = await api.panelTecnico()
          if (cancelled) return
          setSelectedRole("Técnico")
          setTechnicianPanel(panel)
          setScreen("technician-dashboard")
        } else {
          const profile = await api.perfilTaller()
          if (cancelled) return
          setSelectedRole("Taller")
          setWorkshopProfile(profile)
          setScreen("workshop-dashboard")
        }
      } catch {
        if (!cancelled) clearSession()
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  // --- La solicitud activa manda el estado de las pantallas de búsqueda y seguimiento ---
  useEffect(() => {
    if (!activeRequest) return
    setServiceStatus(activeRequest.status)
    setSearchStage(activeRequest.searchStage)
    setEta(
      activeRequest.status === "arrived" || activeRequest.status === "finished"
        ? 0
        : activeRequest.etaMinutes,
    )
  }, [
    activeRequest?.status,
    activeRequest?.etaMinutes,
    activeRequest?.searchStage,
  ])

  useEffect(() => {
    if (screen !== "subscription") setPlanChangeNotice(null)
  }, [screen])

  // --- Actualización periódica (reemplaza los temporizadores simulados del prototipo) ---
  useEffect(() => {
    if (session?.role !== "CONDUCTOR") return
    if (!["dashboard", "searching", "tracking"].includes(screen)) return
    const timer = window.setInterval(() => {
      api.cuenta().then(setAccount).catch(() => undefined)
    }, 2000)
    return () => window.clearInterval(timer)
  }, [session, screen])

  useEffect(() => {
    if (session?.role !== "TECNICO" || screen !== "technician-dashboard") return
    const lastOf = (panel: TecnicoPanelDto | null) =>
      panel && panel.notifications.length > 0
        ? panel.notifications[panel.notifications.length - 1]
        : null
    let lastNotification = lastOf(technicianPanel)
    const timer = window.setInterval(() => {
      api
        .panelTecnico()
        .then((panel) => {
          // Una notificación nueva para el técnico es el aviso de cancelación del conductor.
          const latest = lastOf(panel)
          if (latest && latest !== lastNotification) setTechnicianMessage(latest)
          lastNotification = latest
          setTechnicianPanel(panel)
        })
        .catch(() => undefined)
    }, 2000)
    return () => window.clearInterval(timer)
  }, [session, screen])

  useEffect(() => {
    if (session?.role !== "CONDUCTOR") return
    if (screen === "dashboard" || screen === "workshops" || screen === "workshop-detail") {
      api.talleres().then(setWorkshopDirectory).catch(() => undefined)
    }
  }, [session, screen])

  useEffect(() => {
    if (session?.role !== "CONDUCTOR" || screen !== "pico-y-placa") return
    setVialError("")
    api
      .vial()
      .then(setVial)
      .catch((error: unknown) => setVialError(describeError(error)))
  }, [session, screen])

  function openDocumentationTarget(
    storyId: StoryId,
    target: { label: string; screen: Screen },
  ) {
    setShowDemoMenu(false)
    setShowAssistanceCancel(false)
    setShowCancelModal(false)
    setChangeTarget(null)

    if (storyId === "HU-03") {
      setPaymentStatus(target.label.includes("rechazado") ? "rejected" : "success")
    }
    if (storyId === "HU-09") {
      setTechnicianPaymentStatus(
        target.label.includes("rechazado") ? "rejected" : "success",
      )
    }
    if (storyId === "HU-11") {
      setWorkshopPaymentStatus(
        target.label.includes("rechazado") ? "rejected" : "success",
      )
    }

    void (async () => {
      try {
        const publicScreens: Screen[] = [
          "technician-register",
          "technician-checkout",
          "technician-result",
          "workshop-register",
          "workshop-checkout",
          "workshop-result",
        ]
        if (publicScreens.includes(target.screen)) {
          setScreen(target.screen)
          return
        }
        if (target.screen === "technician-dashboard") {
          await completeLogin("Técnico", DOCUMENTATION_TECHNICIAN_EMAIL, DEMO_PASSWORD)
          return
        }
        if (target.screen === "workshop-dashboard") {
          await completeLogin("Taller", DOCUMENTATION_WORKSHOP_EMAIL, DEMO_PASSWORD)
          return
        }
        let data = account
        if (session?.role !== "CONDUCTOR" || !data) {
          await completeLogin("Conductor", DEMO_EMAIL, DEMO_PASSWORD)
          data = await api.cuenta()
        }
        const needsRequest = target.screen === "searching" || target.screen === "tracking"
        const hasRequest = Boolean(activeRequestId)
        if (needsRequest && !hasRequest) {
          setScreen("assistance")
          return
        }
        if (storyId === "HU-04" && target.label === "Cancelar plan") {
          setShowCancelModal(true)
        }
        if (storyId === "HU-08") {
          setShowAssistanceCancel(true)
        }
        setScreen(target.screen)
      } catch (error) {
        setFlashMessage(describeError(error))
      }
    })()
  }

  async function requestAssistance() {
    if (
      !currentUser ||
      !activePlan ||
      assistanceLimitReached ||
      !selectedFailure
    )
      return
    const location = locationAvailable
      ? "Carrera 43A con calle 10, El Poblado"
      : manualLocation.trim()
    if (!location) return

    setBusy(true)
    setAssistanceError("")
    try {
      const result = await api.solicitarAsistencia({ type: selectedFailure, location })
      setAccount(result.account)
      setActiveRequestId(result.requestId)
      setSearchStage("nearby")
      setServiceStatus("searching")
      setEta(6)
      setFlashMessage("")
      setScreen("searching")
    } catch (error) {
      setAssistanceError(describeError(error))
    } finally {
      setBusy(false)
    }
  }

  async function cancelAssistance() {
    if (!activeRequestId) return
    const technicianWasAssigned = ["assigned", "en_route", "arrived"].includes(
      serviceStatus,
    )
    try {
      setAccount(await api.cancelarAsistencia(activeRequestId))
      setShowAssistanceCancel(false)
      setFlashMessage(
        technicianWasAssigned
          ? "Solicitud cancelada. El técnico fue notificado."
          : "Solicitud cancelada correctamente.",
      )
      setActiveRequestId(null)
      setServiceStatus("cancelled")
      setScreen("dashboard")
    } catch (error) {
      setShowAssistanceCancel(false)
      setFlashMessage(describeError(error))
    }
  }

  async function submitRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get("name") ?? "").trim()
    const email = String(data.get("email") ?? "")
      .trim()
      .toLowerCase()
    const password = String(data.get("password") ?? "")

    if (!name || !email.includes("@") || password.length < 8) {
      setRegisterError(
        "Revisa los campos. La contraseña debe tener al menos 8 caracteres.",
      )
      return
    }
    setBusy(true)
    try {
      await api.registrar({ name, email, password })
      setRegisterError("")
      await completeLogin("Conductor", email, password)
    } catch (error) {
      setRegisterError(describeError(error))
    } finally {
      setBusy(false)
    }
  }

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = loginEmail.trim().toLowerCase()
    const password = loginPassword
    if (!email.includes("@") || password.length < 8) {
      setLoginError(
        "Correo o contraseña inválidos. Verifica los datos e intenta de nuevo.",
      )
      return
    }
    setBusy(true)
    try {
      await completeLogin(selectedRole, email, password)
      setLoginError("")
    } catch (error) {
      setLoginError(describeError(error))
    } finally {
      setBusy(false)
    }
  }

  async function loginAsDemo() {
    setSelectedRole("Conductor")
    setLoginEmail(DEMO_EMAIL)
    setLoginPassword(DEMO_PASSWORD)
    setLoginError("")
    try {
      await completeLogin("Conductor", DEMO_EMAIL, DEMO_PASSWORD)
    } catch (error) {
      setLoginError(describeError(error))
      setScreen("login")
    }
  }

  function logout() {
    clearSession()
    setLoginEmail("")
    setLoginPassword("")
    setLoginError("")
    setRegisterError("")
    setVehicleError("")
    setLockedFeature(null)
    setChangeTarget(null)
    setShowCancelModal(false)
    setShowAssistanceCancel(false)
    setActiveRequestId(null)
    setSelectedFailure("")
    setFlashMessage("")
    setAssistanceError("")
    setScreen("login")
  }

  function logoutTechnician() {
    clearSession()
    setLoginEmail("")
    setLoginPassword("")
    setLoginError("")
    setTechnicianMessage("")
    setSelectedRole("Técnico")
    setScreen("login")
  }

  function logoutWorkshop() {
    clearSession()
    setLoginEmail("")
    setLoginPassword("")
    setLoginError("")
    setSelectedRole("Taller")
    setScreen("login")
  }

  async function submitTechnicianRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: Partial<Record<keyof TechnicianDraft, string>> = {}
    if (!technicianDraft.name.trim())
      errors.name = "Ingresa tu nombre completo."
    if (!technicianDraft.email.includes("@"))
      errors.email = "Ingresa un correo válido."
    if (technicianDraft.password.length < 8)
      errors.password = "Usa al menos 8 caracteres."
    if (technicianDraft.phone.replace(/\D/g, "").length < 10)
      errors.phone = "Ingresa un celular válido."
    if (!technicianDraft.coverageZone.trim())
      errors.coverageZone = "Indica tu zona de cobertura."
    if (technicianDraft.specialties.length === 0)
      errors.specialties = "Selecciona al menos una especialidad."
    const normalizedEmail = technicianDraft.email.toLowerCase().trim()
    if (!errors.email) {
      try {
        if (!(await api.correoDisponible(normalizedEmail)))
          errors.email = "El correo ya está registrado."
      } catch (error) {
        errors.email = describeError(error)
      }
    }
    setTechnicianErrors(errors)
    if (Object.keys(errors).length > 0) return
    setTechnicianDraft((current) => ({ ...current, email: normalizedEmail }))
    setScreen("technician-checkout")
  }

  async function submitTechnicianPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const cardNumber = String(data.get("cardNumber") ?? "").replace(/\s/g, "")
    setBusy(true)
    try {
      const result = await api.registrarTecnico({
        name: technicianDraft.name.trim(),
        email: technicianDraft.email.toLowerCase(),
        password: technicianDraft.password,
        phone: technicianDraft.phone,
        coverageZone: technicianDraft.coverageZone,
        specialties: technicianDraft.specialties,
        cardNumber,
      })
      setTechnicianPaymentStatus(result.status)
      if (result.status === "success" && result.session) {
        guardarSesion(result.session)
        setSession(result.session)
        setAccount(null)
        setWorkshopProfile(null)
        setTechnicianPanel(await api.panelTecnico())
      }
      setScreen("technician-result")
    } catch (error) {
      setTechnicianErrors({ email: describeError(error) })
      setScreen("technician-register")
    } finally {
      setBusy(false)
    }
  }

  async function toggleTechnicianAvailability() {
    if (technicianActiveRequest || !currentTechnician) return
    try {
      setTechnicianPanel(await api.disponibilidad(!currentTechnician.available))
      setTechnicianMessage("")
    } catch (error) {
      setTechnicianMessage(describeError(error))
    }
  }

  async function acceptIncomingRequest() {
    if (!incomingRequest) return
    try {
      setTechnicianPanel(await api.aceptar(incomingRequest.request.id))
      setTechnicianMessage(
        "Solicitud aceptada. Dirígete a la ubicación del conductor.",
      )
    } catch (error) {
      setTechnicianMessage(describeError(error))
      api.panelTecnico().then(setTechnicianPanel).catch(() => undefined)
    }
  }

  async function rejectIncomingRequest() {
    if (!incomingRequest) return
    try {
      setTechnicianPanel(await api.rechazar(incomingRequest.request.id))
      setTechnicianMessage(
        "Solicitud rechazada. Continuará disponible para otros técnicos.",
      )
    } catch (error) {
      setTechnicianMessage(describeError(error))
    }
  }

  async function finishTechnicianService() {
    if (!technicianActiveRequest) return
    try {
      setTechnicianPanel(await api.finalizar(technicianActiveRequest.request.id))
      setTechnicianMessage(
        "Servicio finalizado y guardado en el historial del conductor.",
      )
    } catch (error) {
      setTechnicianMessage(describeError(error))
    }
  }

  function switchToTechnicianAccess() {
    clearSession()
    setSelectedRole("Técnico")
    setLoginEmail("")
    setLoginPassword("")
    setLoginError("")
    setScreen("login")
  }

  async function submitWorkshopRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: Partial<Record<keyof WorkshopDraft | "location", string>> = {}
    const normalizedNit = workshopDraft.nit.replace(/\D/g, "")
    const normalizedEmail = workshopDraft.email.toLowerCase().trim()
    if (!workshopDraft.name.trim())
      errors.name = "Ingresa el nombre del taller."
    if (normalizedNit.length < 9)
      errors.nit = "Ingresa un NIT o identificación válido."
    if (!workshopDraft.address.trim())
      errors.address = "Ingresa la dirección completa."
    if (!workshopDraft.hours.trim())
      errors.hours = "Indica los horarios de atención."
    if (!normalizedEmail.includes("@"))
      errors.email = "Ingresa un correo válido."
    if (workshopDraft.password.length < 8)
      errors.password = "Usa al menos 8 caracteres."
    if (workshopDraft.services.length === 0)
      errors.services = "Selecciona al menos un servicio."
    if (!workshopLocationConfirmed)
      errors.location = "Confirma la ubicación del taller en el mapa."
    try {
      if (!errors.nit && !(await api.nitDisponible(normalizedNit)))
        errors.nit = "Ya existe un taller registrado con este NIT."
      if (!errors.email && !(await api.correoDisponible(normalizedEmail)))
        errors.email = "El correo ya está registrado."
    } catch (error) {
      errors.email = describeError(error)
    }
    setWorkshopErrors(errors)
    if (Object.keys(errors).length > 0) return
    setWorkshopDraft((current) => ({
      ...current,
      nit: normalizedNit,
      email: normalizedEmail,
    }))
    setScreen("workshop-checkout")
  }

  async function submitWorkshopPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const cardNumber = String(data.get("cardNumber") ?? "").replace(/\s/g, "")
    setBusy(true)
    try {
      const result = await api.registrarTaller({
        name: workshopDraft.name.trim(),
        nit: workshopDraft.nit.replace(/\D/g, ""),
        email: workshopDraft.email.toLowerCase(),
        password: workshopDraft.password,
        address: workshopDraft.address,
        hours: workshopDraft.hours,
        services: workshopDraft.services,
        cardNumber,
      })
      setWorkshopPaymentStatus(result.status)
      if (result.status === "success" && result.session) {
        guardarSesion(result.session)
        setSession(result.session)
        setAccount(null)
        setTechnicianPanel(null)
        setWorkshopProfile(await api.perfilTaller())
      }
      setScreen("workshop-result")
    } catch (error) {
      setWorkshopErrors({ email: describeError(error) })
      setScreen("workshop-register")
    } finally {
      setBusy(false)
    }
  }

  async function submitVehicle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const plate = String(data.get("plate") ?? "")
      .trim()
      .toUpperCase()
    const brand = String(data.get("brand") ?? "").trim()
    const model = String(data.get("model") ?? "").trim()
    const mileage = Number(data.get("mileage"))

    if (
      !/^[A-Z]{3}\d{2}[A-Z]$/.test(plate) ||
      !brand ||
      !model ||
      mileage < 0
    ) {
      setVehicleError(
        "Completa todos los campos. Usa una placa válida, por ejemplo ABC12D.",
      )
      return
    }
    setBusy(true)
    try {
      setAccount(await api.registrarVehiculo({ plate, brand, model, mileage }))
      setVehicleError("")
      setScreen("vehicles")
    } catch (error) {
      setVehicleError(describeError(error))
    } finally {
      setBusy(false)
    }
  }

  function choosePlan(planId: PlanId) {
    setSelectedPlanId(planId)
    if (activePlanId && activePlanId !== planId) {
      setChangeTarget(planId)
      return
    }
    if (activePlanId === planId) {
      setScreen("subscription")
      return
    }
    setScreen("checkout")
  }

  async function submitPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const cardNumber = String(data.get("cardNumber") ?? "").replace(/\s/g, "")
    setBusy(true)
    try {
      const result = await api.contratarPlan(selectedPlan.id, cardNumber)
      setPaymentStatus(result.status)
      setAccount(result.account)
    } catch (error) {
      setPaymentStatus("rejected")
      setFlashMessage(describeError(error))
    } finally {
      setBusy(false)
    }
    setScreen("payment-result")
  }

  async function confirmPlanChange() {
    const target = changeTarget
    const targetName = changeTargetPlan?.name ?? ""
    const charge = changeCharge
    setChangeTarget(null)
    if (!target) return
    try {
      setAccount(await api.cambiarPlan(target))
      setPlanChangeNotice({
        tone: "success",
        text:
          charge > 0
            ? `Pago aprobado. Se cobraron ${formatCop(charge)} y tu plan ahora es ${targetName}.`
            : `Plan actualizado a ${targetName}.`,
      })
    } catch (error) {
      setPlanChangeNotice({ tone: "warning", text: describeError(error) })
    }
    setScreen("subscription")
  }

  async function confirmCancelSubscription() {
    setShowCancelModal(false)
    try {
      setAccount(await api.cancelarSuscripcion())
    } catch (error) {
      setFlashMessage(describeError(error))
    }
  }

  function openFeature(feature: FeatureId) {
    if (!activePlan?.features[feature]) {
      setLockedFeature(feature)
      return
    }
    if (feature === "history") setScreen("history")
    if (feature === "maintenance") setScreen("maintenance-alerts")
    if (feature === "pico") setScreen("pico-y-placa")
  }

  async function submitMaintenanceAlert(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const vehicleId = Number(data.get("vehicleId"))
    const title = String(data.get("title") ?? "").trim()
    const triggerKm = Number(data.get("triggerKm"))
    const triggerDate = String(data.get("triggerDate") ?? "")

    if (!vehicleId || !title || (!triggerKm && !triggerDate)) return

    try {
      setAccount(
        await api.crearAlerta({
          vehicleId,
          title,
          triggerKm: triggerKm || undefined,
          triggerDate: triggerDate || undefined,
        }),
      )
      setFlashMessage("Alerta programada correctamente")
      setScreen("maintenance-alerts")
    } catch (error) {
      setFlashMessage(describeError(error))
    }
  }

  async function submitMaintenanceRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const vehicleId = Number(data.get("vehicleId"))
    const title = String(data.get("title") ?? "").trim()
    const date = String(data.get("date") ?? "")
    const mileage = Number(data.get("mileage"))

    if (!vehicleId || !title || !date) return

    try {
      setAccount(
        await api.registrarMantenimiento({ vehicleId, title, date, mileage }),
      )
      setFlashMessage(
        "Mantenimiento registrado y próximas alertas reprogramadas.",
      )
      setScreen("history")
    } catch (error) {
      setFlashMessage(describeError(error))
    }
  }

  const navItems = [
    { id: "home", label: "Inicio", icon: <Icon name="home" /> },
    { id: "vehicles", label: "Vehículos", icon: <Icon name="bike" /> },
    { id: "account", label: "Cuenta", icon: <Icon name="user" /> },
  ]

  return (
    <div className="min-h-screen bg-ground text-text md:flex">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,107,0,0.08),transparent_34%)]" />
      <main className="relative mx-auto min-h-screen max-w-md px-4 pb-28 pt-6 sm:px-6 md:ml-20 md:flex-1 md:max-w-3xl md:py-10 md:pb-10">
        {screen === "story-index" && (
          <div>
            <ScreenHeader
              story="Índice de historias de usuario"
              title="Índice de historias de usuario"
              description="Nomenclatura oficial, actores, releases y accesos directos a las pantallas y estados principales."
              onBack={() => setScreen("dashboard")}
            />
            <div className="overflow-hidden rounded-2xl border border-border bg-surface">
              <div className="overflow-x-auto">
                <table className="w-full min-w-2xl border-collapse text-left text-sm">
                  <thead className="bg-surface-2 text-xs uppercase tracking-wider text-muted">
                    <tr>
                      <th className="px-4 py-3 font-semibold">ID</th>
                      <th className="px-4 py-3 font-semibold">Historia</th>
                      <th className="px-4 py-3 font-semibold">Actor</th>
                      <th className="px-4 py-3 font-semibold">Release</th>
                      <th className="px-4 py-3 font-semibold">Pantallas y estados</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {USER_STORIES.map((story) => (
                      <tr key={story.id} className="align-top">
                        <td className="px-4 py-4 font-display text-base font-bold text-alert">
                          {story.id}
                        </td>
                        <td className="px-4 py-4 font-semibold text-text">
                          {story.name}
                        </td>
                        <td className="px-4 py-4 text-xs leading-relaxed text-subtle">
                          {story.actor}
                        </td>
                        <td className="px-4 py-4">
                          <span className="rounded-full bg-alert-dim px-2 py-1 text-xs font-semibold uppercase text-orange-200">
                            {story.release}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex min-w-48 flex-wrap gap-1">
                            {STORY_TARGETS[story.id].map((target) => (
                              <Button
                                key={`${target.screen}-${target.label}`}
                                variant="ghost"
                                className="min-h-0 px-2 py-1 text-left text-xs text-alert"
                                onClick={() =>
                                  openDocumentationTarget(story.id, target)
                                }
                              >
                                {target.label}
                              </Button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {screen === "welcome" && (
          <div className="flex min-h-[calc(100vh-3rem)] flex-col">
            <Brand />
            <div className="mt-14">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-alert">
                HU-01 · Registro e inicio de sesión · Bienvenida
              </p>
              <p className="font-display text-5xl font-extrabold uppercase leading-[0.92] tracking-wide text-text">
                Asistencia para seguir rodando
              </p>
              <p className="mt-5 text-base leading-relaxed text-subtle">
                Soporte vial, mantenimiento y control de tus vehículos en un
                solo lugar.
              </p>
            </div>

            <div className="mt-10">
              <p className="mb-3 text-sm font-semibold text-text">
                ¿Cómo usarás MotoAssist?
              </p>
              <div className="grid gap-3">
                {[
                  {
                    role: "Conductor" as const,
                    copy: "Administra tus motos y solicita asistencia.",
                    icon: "bike" as const,
                  },
                  {
                    role: "Técnico" as const,
                    copy: "Atiende servicios de asistencia vial.",
                    icon: "spark" as const,
                  },
                  {
                    role: "Taller" as const,
                    copy: "Gestiona mantenimientos y clientes.",
                    icon: "card" as const,
                  },
                ].map((item) => (
                  <Button
                    key={item.role}
                    type="button"
                    variant="secondary"
                    onClick={() => setSelectedRole(item.role)}
                    className={`min-h-20 justify-start gap-4 rounded-2xl p-4 text-left ${
                      selectedRole === item.role
                        ? "border-alert bg-alert-dim/60"
                        : "border-border bg-surface hover:border-muted"
                    }`}
                    aria-pressed={selectedRole === item.role}
                  >
                    <span
                      className={`grid size-11 shrink-0 place-items-center rounded-xl ${
                        selectedRole === item.role
                          ? "bg-alert text-white"
                          : "bg-surface-2 text-muted"
                      }`}
                    >
                      <Icon name={item.icon} />
                    </span>
                    <span className="flex-1">
                      <span className="block font-display text-xl font-bold uppercase tracking-wide text-text">
                        {item.role}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                        {item.copy}
                      </span>
                    </span>
                    {selectedRole === item.role && (
                      <Icon name="check" className="size-5 text-alert" />
                    )}
                  </Button>
                ))}
              </div>
            </div>

            <div className="mt-auto grid gap-3 pt-8">
              <Button
                fullWidth
                onClick={() => {
                  if (selectedRole === "Técnico")
                    setScreen("technician-register")
                  else if (selectedRole === "Taller")
                    setScreen("workshop-register")
                  else setScreen("register")
                }}
              >
                Crear cuenta
              </Button>
              <Button
                fullWidth
                variant="ghost"
                onClick={() => setScreen("login")}
              >
                Ya tengo cuenta
              </Button>
            </div>
          </div>
        )}

        {screen === "register" && (
          <div>
            <ScreenHeader
              story="HU-01 · Registro e inicio de sesión · Registro"
              title="Crea tu cuenta"
              description="Regístrate como conductor y empieza a proteger tus recorridos."
              onBack={() => setScreen("welcome")}
            />
            <form className="grid gap-4" onSubmit={submitRegister} noValidate>
              <Input
                label="Nombre completo"
                name="name"
                autoComplete="name"
                placeholder="Ej. Valentina Ríos"
                required
              />
              <Input
                label="Correo electrónico"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="nombre@correo.com"
                required
              />
              <Input
                label="Contraseña"
                name="password"
                type="password"
                autoComplete="new-password"
                hint="Mínimo 8 caracteres."
                required
                minLength={8}
              />
              {registerError && <FieldError>{registerError}</FieldError>}
              <Button type="submit" fullWidth className="mt-2">
                Crear cuenta
              </Button>
            </form>
            <p className="mt-6 text-center text-sm text-muted">
              ¿Ya tienes cuenta?{" "}
              <Button
                type="button"
                variant="ghost"
                onClick={() => setScreen("login")}
                className="px-1 text-alert hover:text-orange-300"
              >
                Inicia sesión
              </Button>
            </p>
          </div>
        )}

        {screen === "login" && (
          <div>
            <ScreenHeader
              story={
                selectedRole === "Técnico"
                  ? "HU-09 · Registro y suscripción del técnico · Inicio de sesión"
                  : selectedRole === "Taller"
                    ? "HU-11 · Registro del taller · Inicio de sesión"
                    : "HU-01 · Registro e inicio de sesión · Inicio de sesión"
              }
              title={
                selectedRole === "Técnico"
                  ? "Acceso del técnico"
                  : selectedRole === "Taller"
                    ? "Acceso del taller"
                    : "Bienvenido de vuelta"
              }
              description={
                selectedRole === "Técnico"
                  ? "Ingresa con tu cuenta habilitada para gestionar solicitudes."
                  : selectedRole === "Taller"
                    ? "Ingresa para administrar la información visible de tu taller."
                    : "Ingresa para continuar administrando tu protección."
              }
              onBack={() => setScreen("welcome")}
            />
            <form className="grid gap-4" onSubmit={submitLogin} noValidate>
              <Input
                label="Correo electrónico"
                name="email"
                type="email"
                autoComplete="email"
                value={loginEmail}
                onChange={(event) => {
                  setLoginEmail(event.target.value)
                  setLoginError("")
                }}
                required
              />
              <Input
                label="Contraseña"
                name="password"
                type="password"
                autoComplete="current-password"
                value={loginPassword}
                onChange={(event) => {
                  setLoginPassword(event.target.value)
                  setLoginError("")
                }}
                required
              />
              {loginError && <FieldError>{loginError}</FieldError>}
              <Button type="submit" fullWidth className="mt-2">
                Iniciar sesión
              </Button>
              <Button variant="ghost" fullWidth>
                Olvidé mi contraseña
              </Button>
            </form>
            {selectedRole === "Técnico" && (
              <div className="mt-6 border-t border-border pt-5 text-center">
                <p className="text-xs text-muted">
                  ¿Aún no tienes una cuenta habilitada?
                </p>
                <Button
                  variant="ghost"
                  className="mt-1 text-alert hover:text-orange-300"
                  onClick={() => setScreen("technician-register")}
                >
                  Registrarme como técnico
                </Button>
              </div>
            )}
            {selectedRole === "Taller" && (
              <div className="mt-6 border-t border-border pt-5 text-center">
                <p className="text-xs text-muted">
                  ¿Quieres publicar tu taller en MotoAssist?
                </p>
                <Button
                  variant="ghost"
                  className="mt-1 text-alert hover:text-orange-300"
                  onClick={() => setScreen("workshop-register")}
                >
                  Registrar mi taller
                </Button>
              </div>
            )}
            {selectedRole === "Conductor" && (
              <div className="mt-6 border-t border-border pt-5 text-center">
                <p className="text-xs text-muted">
                  ¿Quieres probar? Usa la cuenta demo
                </p>
                <Button
                  variant="ghost"
                  className="mt-1 text-alert hover:text-orange-300"
                  onClick={loginAsDemo}
                >
                  Entrar como demo
                </Button>
              </div>
            )}
          </div>
        )}

        {screen === "technician-register" && (
          <div>
            <ScreenHeader
              story="HU-09 · Registro y suscripción del técnico · Registro"
              title="Únete a la red"
              description="Completa tu perfil profesional para recibir solicitudes de asistencia."
              onBack={() => setScreen("welcome")}
            />
            <form
              className="grid gap-4"
              onSubmit={submitTechnicianRegistration}
              noValidate
            >
              <Input
                label="Nombre completo"
                value={technicianDraft.name}
                onChange={(event) =>
                  setTechnicianDraft((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                error={technicianErrors.name}
                placeholder="Ej. Andrés Gómez"
                required
              />
              <Input
                label="Correo electrónico"
                type="email"
                value={technicianDraft.email}
                onChange={(event) =>
                  setTechnicianDraft((current) => ({
                    ...current,
                    email: event.target.value,
                  }))
                }
                error={technicianErrors.email}
                placeholder="tecnico@correo.com"
                required
              />
              <Input
                label="Celular"
                type="tel"
                value={technicianDraft.phone}
                onChange={(event) =>
                  setTechnicianDraft((current) => ({
                    ...current,
                    phone: event.target.value,
                  }))
                }
                error={technicianErrors.phone}
                placeholder="300 456 7890"
                required
              />
              <Input
                label="Contraseña"
                type="password"
                value={technicianDraft.password}
                onChange={(event) =>
                  setTechnicianDraft((current) => ({
                    ...current,
                    password: event.target.value,
                  }))
                }
                error={technicianErrors.password}
                hint="Mínimo 8 caracteres."
                required
              />
              <div>
                <p className="text-sm font-medium text-text">
                  Especialidades{" "}
                  <span className="text-emergency" aria-hidden="true">
                    *
                  </span>
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TECHNICIAN_SPECIALTIES.map((specialty) => {
                    const selected =
                      technicianDraft.specialties.includes(specialty)
                    return (
                      <Button
                        key={specialty}
                        variant="secondary"
                        className={`min-h-11 rounded-full px-4 py-2 text-xs ${
                          selected
                            ? "border-alert bg-alert-dim text-orange-200"
                            : ""
                        }`}
                        aria-pressed={selected}
                        onClick={() => {
                          setTechnicianDraft((current) => ({
                            ...current,
                            specialties: selected
                              ? current.specialties.filter(
                                  (item) => item !== specialty,
                                )
                              : [...current.specialties, specialty],
                          }))
                          setTechnicianErrors((current) => ({
                            ...current,
                            specialties: undefined,
                          }))
                        }}
                      >
                        {selected && <Icon name="check" className="size-4" />}
                        {specialty}
                      </Button>
                    )
                  })}
                </div>
                {technicianErrors.specialties && (
                  <p className="mt-2 text-xs text-red-400">
                    {technicianErrors.specialties}
                  </p>
                )}
              </div>
              <Input
                label="Zona de cobertura"
                value={technicianDraft.coverageZone}
                onChange={(event) =>
                  setTechnicianDraft((current) => ({
                    ...current,
                    coverageZone: event.target.value,
                  }))
                }
                error={technicianErrors.coverageZone}
                placeholder="Ej. Medellín, Envigado y Sabaneta"
                required
              />
              {Object.keys(technicianErrors).length > 0 && (
                <FieldError>
                  Completa los campos resaltados antes de continuar.
                </FieldError>
              )}
              <Button type="submit" fullWidth>
                Continuar al pago
              </Button>
            </form>
          </div>
        )}

        {screen === "technician-checkout" && (
          <div>
            <ScreenHeader
              story="HU-09 · Registro y suscripción del técnico · Suscripción"
              title="Habilita tu cuenta"
              description="La inscripción te permite recibir y gestionar solicitudes en tu zona."
              onBack={() => setScreen("technician-register")}
            />
            <Card className="border-alert/40">
              <p className="text-xs font-semibold uppercase tracking-widest text-alert">
                Inscripción profesional
              </p>
              <div className="mt-2 flex items-baseline gap-1">
                <p className="font-display text-4xl font-extrabold">
                  {formatCop(TECHNICIAN_MONTHLY_FEE)}
                </p>
                <span className="text-xs text-muted">/ mes</span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Perfil visible, recepción de solicitudes y gestión de servicios.
              </p>
            </Card>
            <form
              className="mt-5 grid gap-4"
              onSubmit={submitTechnicianPayment}
            >
              <Input
                label="Nombre en la tarjeta"
                name="cardholder"
                defaultValue={technicianDraft.name}
                required
              />
              <Input
                label="Número de tarjeta"
                name="cardNumber"
                inputMode="numeric"
                defaultValue="4242 4242 4242 4242"
                hint="Usa una tarjeta terminada en 0000 para simular un rechazo."
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Vencimiento"
                  name="expiry"
                  defaultValue="12/28"
                  required
                />
                <Input
                  label="CVV"
                  name="cvv"
                  type="password"
                  inputMode="numeric"
                  defaultValue="123"
                  required
                />
              </div>
              <Button type="submit" fullWidth icon={<Icon name="card" />}>
                Pagar inscripción
              </Button>
            </form>
          </div>
        )}

        {screen === "technician-result" && (
          <div className="flex min-h-[75vh] items-center">
            {technicianPaymentStatus === "success" ? (
              <StateMessage
                title="HU-09 · Registro y suscripción del técnico · Cuenta habilitada"
                description="El registro y el pago fueron exitosos. Ya puedes administrar tu disponibilidad."
                icon={<Icon name="check" className="size-7" />}
                action={
                  <Button onClick={() => setScreen("technician-dashboard")}>
                    Ir al panel técnico
                  </Button>
                }
              />
            ) : (
              <StateMessage
                tone="error"
                title="HU-09 · Registro y suscripción del técnico · Pago rechazado"
                description="La cuenta no fue habilitada. Verifica los datos de pago e intenta nuevamente."
                icon={<Icon name="warning" className="size-7" />}
                action={
                  <Button
                    variant="emergency"
                    onClick={() => setScreen("technician-checkout")}
                  >
                    Reintentar
                  </Button>
                }
              />
            )}
          </div>
        )}

        {screen === "technician-dashboard" && currentTechnician && (
          <div>
            <div className="mb-7 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-alert">
                  HU-10 · Gestionar disponibilidad y atender solicitudes · Panel del técnico
                </p>
                <p className="mt-1 font-display text-3xl font-extrabold uppercase tracking-wide">
                  {currentTechnician.name}
                </p>
                <p className="text-xs text-muted">
                  {currentTechnician.coverageZone}
                </p>
              </div>
              <Button
                variant="ghost"
                className="px-3 text-xs text-muted"
                onClick={logoutTechnician}
              >
                Cerrar sesión
              </Button>
            </div>

            <Button
              fullWidth
              variant={currentTechnician.available ? "primary" : "secondary"}
              disabled={Boolean(technicianActiveRequest)}
              onClick={toggleTechnicianAvailability}
              className={`min-h-24 justify-between rounded-2xl px-5 ${
                currentTechnician.available
                  ? "bg-success text-white hover:bg-green-500"
                  : ""
              }`}
            >
              <span className="text-left">
                <span className="block text-xs font-semibold uppercase tracking-widest opacity-75">
                  Estado actual
                </span>
                <span className="mt-1 block font-display text-3xl font-extrabold uppercase tracking-wide">
                  {technicianActiveRequest
                    ? "En servicio"
                    : currentTechnician.available
                      ? "Disponible"
                      : "No disponible"}
                </span>
              </span>
              <span
                className={`relative h-8 w-14 rounded-full transition ${
                  currentTechnician.available ? "bg-white/30" : "bg-ground"
                }`}
              >
                <span
                  className={`absolute top-1 size-6 rounded-full bg-white shadow transition-all ${
                    currentTechnician.available ? "left-7" : "left-1"
                  }`}
                />
              </span>
            </Button>

            {technicianMessage && (
              <Alert
                title={
                  technicianActiveRequest
                    ? "En servicio"
                    : technicianMessage.includes("canceló")
                      ? "Solicitud cancelada"
                      : "Estado actualizado"
                }
                tone={
                  technicianMessage.includes("rechazada") ||
                  technicianMessage.includes("canceló")
                    ? "warning"
                    : "success"
                }
                className="mt-4"
              >
                {technicianMessage}
              </Alert>
            )}

            {technicianActiveRequest ? (
              <div className="mt-6">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-alert">
                  Servicio activo
                </p>
                <Card className="mb-4 border-alert/40">
                  <p className="font-display text-2xl font-bold uppercase tracking-wide">
                    {technicianActiveRequest.request.type}
                  </p>
                  <p className="mt-2 text-sm text-subtle">
                    {technicianActiveRequest.request.location}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Conductor a 2,4 km · Medellín
                  </p>
                </Card>
                <SimulatedMap />
                <Button
                  fullWidth
                  className="mt-4"
                  onClick={finishTechnicianService}
                >
                  Marcar como finalizado
                </Button>
              </div>
            ) : currentTechnician.available ? (
              incomingRequest ? (
                <div className="mt-6">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-alert">
                      Nueva solicitud
                    </p>
                    <span className="flex items-center gap-2 text-xs text-success">
                      <span className="size-2 animate-pulse rounded-full bg-success" />
                      En vivo
                    </span>
                  </div>
                  <Card className="border-emergency/40">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-3xl font-extrabold uppercase tracking-wide">
                          {incomingRequest.request.type}
                        </p>
                        <p className="mt-2 text-sm text-subtle">
                          {incomingRequest.request.location}
                        </p>
                      </div>
                      <span className="rounded-full bg-emergency-dim px-3 py-1 text-xs font-semibold text-red-300">
                        2,4 km
                      </span>
                    </div>
                    <div className="mt-4">
                      <SimulatedMap />
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <Button
                        variant="secondary"
                        onClick={rejectIncomingRequest}
                      >
                        Rechazar
                      </Button>
                      <Button onClick={acceptIncomingRequest}>Aceptar</Button>
                    </div>
                  </Card>
                </div>
              ) : (
                <div className="mt-6">
                  <StateMessage
                    title="HU-10 · Gestionar disponibilidad y atender solicitudes · Esperando solicitudes"
                    description="Te avisaremos cuando un conductor necesite ayuda dentro de tu zona."
                    icon={<Icon name="spark" className="size-7" />}
                  />
                </div>
              )
            ) : (
              <div className="mt-6">
                <StateMessage
                  title="HU-10 · Gestionar disponibilidad y atender solicitudes · No disponible"
                  description="Activa tu disponibilidad para comenzar a recibir solicitudes cercanas."
                  icon={<Icon name="lock" className="size-7" />}
                />
              </div>
            )}
          </div>
        )}

        {screen === "workshop-register" && (
          <div>
            <ScreenHeader
              story="HU-11 · Registro del taller · Registro"
              title="Publica tu taller"
              description="Completa la información que verán los conductores cercanos."
              onBack={() => setScreen("welcome")}
            />
            <form
              className="grid gap-4"
              onSubmit={submitWorkshopRegistration}
              noValidate
            >
              <Input
                label="Nombre del taller"
                value={workshopDraft.name}
                onChange={(event) =>
                  setWorkshopDraft((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                error={workshopErrors.name}
                placeholder="Ej. MotoLab Envigado"
                required
              />
              <Input
                label="NIT o identificación"
                value={workshopDraft.nit}
                onChange={(event) =>
                  setWorkshopDraft((current) => ({
                    ...current,
                    nit: event.target.value,
                  }))
                }
                error={workshopErrors.nit}
                placeholder="901456789"
                required
              />
              <Input
                label="Correo de acceso"
                type="email"
                value={workshopDraft.email}
                onChange={(event) =>
                  setWorkshopDraft((current) => ({
                    ...current,
                    email: event.target.value,
                  }))
                }
                error={workshopErrors.email}
                placeholder="taller@correo.com"
                required
              />
              <Input
                label="Contraseña"
                type="password"
                value={workshopDraft.password}
                onChange={(event) =>
                  setWorkshopDraft((current) => ({
                    ...current,
                    password: event.target.value,
                  }))
                }
                error={workshopErrors.password}
                hint="Mínimo 8 caracteres."
                required
              />
              <Input
                label="Dirección"
                value={workshopDraft.address}
                onChange={(event) => {
                  setWorkshopDraft((current) => ({
                    ...current,
                    address: event.target.value,
                  }))
                  setWorkshopLocationConfirmed(false)
                }}
                error={workshopErrors.address}
                placeholder="Ej. Carrera 43A # 30 Sur-22, Envigado"
                required
              />
              <div>
                <p className="mb-2 text-sm font-medium text-text">
                  Ubicación en el mapa
                </p>
                <SimulatedMap />
                <Button
                  fullWidth
                  variant={workshopLocationConfirmed ? "secondary" : "primary"}
                  className="mt-3"
                  disabled={!workshopDraft.address.trim()}
                  onClick={() => {
                    setWorkshopLocationConfirmed(true)
                    setWorkshopErrors((current) => ({
                      ...current,
                      location: undefined,
                    }))
                  }}
                >
                  {workshopLocationConfirmed
                    ? "Ubicación confirmada"
                    : "Confirmar esta ubicación"}
                </Button>
                {workshopErrors.location && (
                  <p className="mt-2 text-xs text-red-400">
                    {workshopErrors.location}
                  </p>
                )}
              </div>
              <Input
                label="Horarios de atención"
                value={workshopDraft.hours}
                onChange={(event) =>
                  setWorkshopDraft((current) => ({
                    ...current,
                    hours: event.target.value,
                  }))
                }
                error={workshopErrors.hours}
                placeholder="Lun–Sáb, 8:00 a. m. – 6:00 p. m."
                required
              />
              <div>
                <p className="text-sm font-medium text-text">
                  Servicios ofrecidos{" "}
                  <span className="text-emergency" aria-hidden="true">
                    *
                  </span>
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {WORKSHOP_SERVICES.map((service) => {
                    const selected = workshopDraft.services.includes(service)
                    return (
                      <Button
                        key={service}
                        variant="secondary"
                        className={`min-h-11 rounded-full px-4 py-2 text-xs ${
                          selected
                            ? "border-alert bg-alert-dim text-orange-200"
                            : ""
                        }`}
                        aria-pressed={selected}
                        onClick={() => {
                          setWorkshopDraft((current) => ({
                            ...current,
                            services: selected
                              ? current.services.filter(
                                  (item) => item !== service,
                                )
                              : [...current.services, service],
                          }))
                          setWorkshopErrors((current) => ({
                            ...current,
                            services: undefined,
                          }))
                        }}
                      >
                        {selected && <Icon name="check" className="size-4" />}
                        {service}
                      </Button>
                    )
                  })}
                </div>
                {workshopErrors.services && (
                  <p className="mt-2 text-xs text-red-400">
                    {workshopErrors.services}
                  </p>
                )}
              </div>
              {Object.keys(workshopErrors).length > 0 && (
                <FieldError>
                  Revisa la información resaltada antes de continuar.
                </FieldError>
              )}
              <Button type="submit" fullWidth>
                Continuar al pago
              </Button>
            </form>
          </div>
        )}

        {screen === "workshop-checkout" && (
          <div>
            <ScreenHeader
              story="HU-11 · Registro del taller · Suscripción"
              title="Activa tu publicación"
              description="Al completar la inscripción, el taller aparecerá para los conductores."
              onBack={() => setScreen("workshop-register")}
            />
            <Card className="border-alert/40">
              <p className="text-xs font-semibold uppercase tracking-widest text-alert">
                Perfil comercial
              </p>
              <p className="mt-2 font-display text-3xl font-extrabold uppercase tracking-wide">
                {workshopDraft.name}
              </p>
              <div className="mt-4 flex items-baseline gap-1">
                <p className="font-display text-4xl font-extrabold">
                  {formatCop(WORKSHOP_MONTHLY_FEE)}
                </p>
                <span className="text-xs text-muted">/ mes</span>
              </div>
            </Card>
            <form className="mt-5 grid gap-4" onSubmit={submitWorkshopPayment}>
              <Input
                label="Nombre en la tarjeta"
                name="cardholder"
                defaultValue={workshopDraft.name}
                required
              />
              <Input
                label="Número de tarjeta"
                name="cardNumber"
                inputMode="numeric"
                defaultValue="4242 4242 4242 4242"
                hint="Usa una tarjeta terminada en 0000 para simular un rechazo."
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Vencimiento"
                  name="expiry"
                  defaultValue="12/28"
                  required
                />
                <Input
                  label="CVV"
                  name="cvv"
                  type="password"
                  inputMode="numeric"
                  defaultValue="123"
                  required
                />
              </div>
              <Button type="submit" fullWidth icon={<Icon name="card" />}>
                Pagar inscripción
              </Button>
            </form>
          </div>
        )}

        {screen === "workshop-result" && (
          <div className="flex min-h-[75vh] items-center">
            {workshopPaymentStatus === "success" ? (
              <StateMessage
                title="HU-11 · Registro del taller · Taller publicado"
                description="El registro y el pago fueron exitosos. Tu taller ya está visible para los conductores."
                icon={<Icon name="check" className="size-7" />}
                action={
                  <Button onClick={() => setScreen("workshop-dashboard")}>
                    Ver perfil del taller
                  </Button>
                }
              />
            ) : (
              <StateMessage
                tone="error"
                title="HU-11 · Registro del taller · Pago rechazado"
                description="El taller todavía no está activo. Verifica los datos de pago e intenta nuevamente."
                icon={<Icon name="warning" className="size-7" />}
                action={
                  <Button
                    variant="emergency"
                    onClick={() => setScreen("workshop-checkout")}
                  >
                    Reintentar
                  </Button>
                }
              />
            )}
          </div>
        )}

        {screen === "workshop-dashboard" && currentWorkshop && (
          <div>
            <div className="mb-7 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-alert">
                  HU-11 · Registro del taller · Perfil del taller
                </p>
                <p className="mt-1 font-display text-3xl font-extrabold uppercase tracking-wide">
                  {currentWorkshop.name}
                </p>
              </div>
              <Button
                variant="ghost"
                className="px-3 text-xs text-muted"
                onClick={logoutWorkshop}
              >
                Cerrar sesión
              </Button>
            </div>
            <Alert
              title="Visible en la plataforma"
              tone="success"
              icon={<Icon name="check" />}
            >
              Los conductores ya pueden encontrar tu taller en “Talleres
              cercanos”.
            </Alert>
            <Card className="mt-4">
              <p className="text-xs uppercase tracking-widest text-muted">
                NIT
              </p>
              <p className="mt-1 text-sm font-semibold">
                {currentWorkshop.nit}
              </p>
              <p className="mt-5 text-xs uppercase tracking-widest text-muted">
                Dirección
              </p>
              <p className="mt-1 text-sm text-subtle">
                {currentWorkshop.address}
              </p>
              <p className="mt-5 text-xs uppercase tracking-widest text-muted">
                Horario
              </p>
              <p className="mt-1 text-sm text-subtle">
                {currentWorkshop.hours}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {currentWorkshop.services.map((service) => (
                  <span
                    key={service}
                    className="rounded-full bg-alert-dim px-3 py-2 text-xs text-orange-200"
                  >
                    {service}
                  </span>
                ))}
              </div>
            </Card>
            <div className="mt-4">
              <SimulatedMap />
            </div>
          </div>
        )}

        {screen === "dashboard" && (
          <div>
            <div className="mb-8 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-muted">
                  Panel principal · Conductor
                </p>
                <p className="font-display text-3xl font-extrabold uppercase tracking-wide text-text">
                  {userName}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Button 
                  variant="ghost" 
                  className="hidden md:flex text-xs border border-border rounded-full px-3 py-1"
                  onClick={() => setShowDemoMenu(true)}
                >
                  Modo demo
                </Button>
                <div className="grid size-11 place-items-center rounded-full border border-border bg-surface-2 font-display text-lg font-bold text-alert">
                  {userName
                    .split(" ")
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)}
                </div>
              </div>
            </div>

            {flashMessage && (
              <Alert
                title="Solicitud actualizada"
                tone="success"
                className="mb-4"
              >
                {flashMessage}
              </Alert>
            )}

            <Button
              variant="emergency"
              fullWidth
              className="mb-4 min-h-20 justify-between rounded-2xl px-5 text-left"
              onClick={() => {
                setSelectedFailure("")
                setLocationAvailable(true)
                setManualLocation("")
                setScreen("assistance")
              }}
            >
              <span>
                <span className="block font-display text-2xl font-extrabold uppercase tracking-wide">
                  Solicitar asistencia
                </span>
                <span className="mt-1 block text-xs font-normal text-red-100">
                  Ayuda vial donde estés
                </span>
              </span>
              <span className="grid size-11 place-items-center rounded-xl bg-white/15">
                <Icon name="warning" className="size-6" />
              </span>
            </Button>

            <Card className="relative overflow-hidden border-alert/30">
              <div className="absolute -right-12 -top-16 size-40 rounded-full bg-alert/10 blur-2xl" />
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-alert">
                {activePlan
                  ? `Plan ${activePlan.name}`
                  : "Activa tu protección"}
              </p>
              <p className="mt-2 font-display text-3xl font-extrabold uppercase leading-none tracking-wide">
                {activePlan
                  ? "Tu cobertura está activa"
                  : "Elige el plan para tu ruta"}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {activePlan
                  ? `${activePlan.assistances} asistencias y hasta ${activePlan.vehicles} vehículos.`
                  : "Compara coberturas desde $19.900 al mes."}
              </p>
              <Button
                className="mt-5"
                onClick={() => setScreen(activePlan ? "subscription" : "plans")}
              >
                {activePlan ? "Gestionar suscripción" : "Ver planes"}
              </Button>
            </Card>

            <div className="mt-7 flex items-end justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-muted">
                  Mi garaje
                </p>
                <p className="font-display text-2xl font-bold uppercase tracking-wide">
                  Mis vehículos
                </p>
              </div>
              <Button
                variant="ghost"
                onClick={() => setScreen("vehicles")}
                className="px-3"
              >
                Ver todos
              </Button>
            </div>

            {vehicles.length > 0 ? (
              <Card className="mt-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-muted">
                      Vehículo principal
                    </p>
                    <p className="mt-1 font-display text-2xl font-bold uppercase tracking-wide">
                      {vehicles[0].brand} {vehicles[0].model}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      Placa {vehicles[0].plate} ·{" "}
                      {vehicles[0].mileage.toLocaleString("es-CO")} km
                    </p>
                  </div>
                  <span className="grid size-12 place-items-center rounded-xl bg-ground text-alert">
                    <Icon name="bike" className="size-7" />
                  </span>
                </div>
              </Card>
            ) : (
              <StateMessage
                title="HU-02 · Registro de vehículo · Sin vehículos"
                description="Registra tu primer vehículo para recibir alertas y solicitar asistencia."
                action={
                  <Button onClick={() => setScreen("vehicle-form")}>
                    Registrar vehículo
                  </Button>
                }
              />
            )}

            <div className="mt-7">
              <p className="text-xs uppercase tracking-[0.16em] text-muted">
                Beneficios del plan
              </p>
              <p className="font-display text-2xl font-bold uppercase tracking-wide">
                Accesos rápidos
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {([
                  ["maintenance", "Mantenimiento"],
                  ["history", "Historial"],
                  ["pico", "Pico y placa"],
                ] as Array<[FeatureId, string]>).map(([feature, label]) => {
                  const included = Boolean(activePlan?.features[feature])
                  return (
                    <Button
                      key={feature}
                      type="button"
                      variant="secondary"
                      onClick={() => openFeature(feature)}
                      className="min-h-28 flex-col items-start justify-start gap-0 rounded-2xl border-border bg-surface p-4 text-left hover:border-muted"
                    >
                      <span
                        className={`grid size-9 place-items-center rounded-lg ${
                          included
                            ? "bg-alert-dim text-alert"
                            : "bg-surface-2 text-muted"
                        }`}
                      >
                        <Icon
                          name={included ? "check" : "lock"}
                          className="size-4"
                        />
                      </span>
                      <span className="mt-3 block text-sm font-semibold text-text">
                        {label}
                      </span>
                      <span className="mt-1 block text-xs text-muted">
                        {included ? "Incluido" : "Bloqueado"}
                      </span>
                    </Button>
                  )
                })}
              </div>
            </div>

            <Button
              fullWidth
              variant="secondary"
              className="mt-4 min-h-20 justify-between rounded-2xl bg-surface px-5 text-left"
              onClick={() => setScreen("workshops")}
            >
              <span>
                <span className="block font-display text-xl font-bold uppercase tracking-wide">
                  Talleres cercanos
                </span>
                <span className="mt-1 block text-xs font-normal text-muted">
                  {visibleWorkshops.length > 0
                    ? `${visibleWorkshops.length} ${
                        visibleWorkshops.length === 1
                          ? "taller disponible"
                          : "talleres disponibles"
                      }`
                    : "Explora servicios cerca de ti"}
                </span>
              </span>
              <Icon name="arrow" className="size-5 text-alert" />
            </Button>
          </div>
        )}

        {screen === "workshops" && (
          <div>
            <ScreenHeader
              story="HU-11 · Registro del taller · Directorio"
              title="Talleres cercanos"
              description="Encuentra talleres activos y consulta sus servicios antes de visitarlos."
              onBack={() => setScreen("dashboard")}
            />
            {visibleWorkshops.length > 0 ? (
              <div className="grid gap-4">
                {visibleWorkshops.map((workshop) => (
                  <Card key={workshop.nit}>
                    <div className="flex items-start gap-4">
                      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-alert-dim text-alert">
                        <Icon name="spark" className="size-6" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-2xl font-bold uppercase tracking-wide">
                          {workshop.name}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-muted">
                          {workshop.address}
                        </p>
                        <p className="mt-3 text-xs font-semibold text-subtle">
                          {workshop.hours}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {workshop.services.slice(0, 3).map((service) => (
                        <span
                          key={service}
                          className="rounded-full bg-surface-2 px-3 py-2 text-[10px] text-subtle"
                        >
                          {service}
                        </span>
                      ))}
                      {workshop.services.length > 3 && (
                        <span className="rounded-full bg-surface-2 px-3 py-2 text-[10px] text-muted">
                          +{workshop.services.length - 3}
                        </span>
                      )}
                    </div>
                    <Button
                      fullWidth
                      variant="secondary"
                      className="mt-4"
                      onClick={() => {
                        setSelectedWorkshopNit(workshop.nit)
                        setScreen("workshop-detail")
                      }}
                    >
                      Ver detalle
                    </Button>
                  </Card>
                ))}
              </div>
            ) : (
              <StateMessage
                title="HU-11 · Registro del taller · Directorio vacío"
                description="Los talleres con inscripción activa aparecerán aquí."
                icon={<Icon name="spark" className="size-7" />}
              />
            )}
          </div>
        )}

        {screen === "workshop-detail" && (
          <div>
            {selectedWorkshop ? (
              <>
                <ScreenHeader
                  story="HU-11 · Registro del taller · Detalle del taller"
                  title={selectedWorkshop.name}
                  description="Información publicada por el taller."
                  onBack={() => setScreen("workshops")}
                />
                <SimulatedMap />
                <Card className="mt-4">
                  <p className="text-xs uppercase tracking-widest text-muted">
                    Dirección
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-text">
                    {selectedWorkshop.address}
                  </p>
                  <p className="mt-5 text-xs uppercase tracking-widest text-muted">
                    Horario
                  </p>
                  <p className="mt-1 text-sm text-text">
                    {selectedWorkshop.hours}
                  </p>
                  <p className="mt-5 text-xs uppercase tracking-widest text-muted">
                    Servicios disponibles
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedWorkshop.services.map((service) => (
                      <span
                        key={service}
                        className="rounded-full bg-alert-dim px-3 py-2 text-xs text-orange-200"
                      >
                        {service}
                      </span>
                    ))}
                  </div>
                </Card>
                <Button fullWidth className="mt-4">
                  Contactar taller
                </Button>
              </>
            ) : (
              <StateMessage
                tone="error"
                title="HU-11 · Registro del taller · Taller no disponible"
                description="Este taller ya no está visible en la plataforma."
                action={
                  <Button onClick={() => setScreen("workshops")}>
                    Volver al directorio
                  </Button>
                }
              />
            )}
          </div>
        )}

        {screen === "vehicles" && (
          <div>
            <ScreenHeader
              story="HU-02 · Registro de vehículo · Vehículos registrados"
              title="Mis vehículos"
              description={`${vehicles.length} de ${activePlan?.vehicles ?? 1} vehículos usados en tu plan.`}
            />
            {vehicles.length > 0 ? (
              <>
                <div className="grid gap-3">
                  {vehicles.map((vehicle, index) => (
                    <Card key={vehicle.id}>
                      <div className="flex items-start gap-4">
                        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-ground text-alert">
                          <Icon name="bike" className="size-7" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-display text-xl font-bold uppercase tracking-wide">
                                {vehicle.brand} {vehicle.model}
                              </p>
                              <p className="mt-1 text-sm text-muted">
                                Placa {vehicle.plate}
                              </p>
                            </div>
                            {index === 0 && (
                              <span className="rounded-full bg-alert-dim px-2 py-1 text-[10px] font-semibold uppercase text-alert">
                                Principal
                              </span>
                            )}
                          </div>
                          <p className="mt-4 text-xs uppercase tracking-wide text-muted">
                            Kilometraje actual
                          </p>
                          <p className="font-display text-2xl font-bold">
                            {vehicle.mileage.toLocaleString("es-CO")}{" "}
                            <span className="text-sm font-normal text-muted">
                              km
                            </span>
                          </p>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
                <Button
                  fullWidth
                  className="mt-5"
                  onClick={() => setScreen("vehicle-form")}
                >
                  Registrar otro vehículo
                </Button>
              </>
            ) : (
              <StateMessage
                title="HU-02 · Registro de vehículo · Sin vehículos"
                description="Agrega tu primer vehículo para gestionar su información y cobertura."
                icon={<Icon name="bike" className="size-7" />}
                action={
                  <Button onClick={() => setScreen("vehicle-form")}>
                    Registrar vehículo
                  </Button>
                }
              />
            )}
          </div>
        )}

        {screen === "vehicle-form" && (
          <div>
            <ScreenHeader
              story="HU-02 · Registro de vehículo · Formulario de registro"
              title="Agrega una moto"
              description="La placa se validará antes de asociarla a tu cuenta."
              onBack={() => setScreen("vehicles")}
            />
            <form className="grid gap-4" onSubmit={submitVehicle} noValidate>
              <Input
                label="Placa"
                name="plate"
                placeholder="ABC12D"
                maxLength={6}
                required
                hint="Sin espacios, por ejemplo ABC12D."
              />
              <Input
                label="Marca"
                name="brand"
                placeholder="Ej. Yamaha"
                required
              />
              <Input
                label="Modelo"
                name="model"
                placeholder="Ej. FZ 2.0"
                required
              />
              <Input
                label="Kilometraje actual"
                name="mileage"
                type="number"
                min={0}
                placeholder="12500"
                required
              />
              {vehicleError && (
                <div className="grid gap-3">
                  <FieldError>{vehicleError}</FieldError>
                  {vehicleError.includes("límite") && (
                    <Button
                      variant="secondary"
                      fullWidth
                      onClick={() => setScreen("plans")}
                    >
                      Cambiar de plan
                    </Button>
                  )}
                </div>
              )}
              <Button type="submit" fullWidth className="mt-2">
                Guardar vehículo
              </Button>
            </form>
          </div>
        )}

        {screen === "assistance" && (
          <div>
            <ScreenHeader
              story="HU-05 · Solicitar asistencia · Formulario de solicitud"
              title="¿Qué ocurrió?"
              description="Selecciona la falla y confirma dónde necesitas ayuda."
              onBack={() => setScreen("dashboard")}
            />

            {!activePlan ? (
              <StateMessage
                title="HU-05 · Solicitar asistencia · Sin suscripción"
                description="Activa un plan para solicitar asistencia vial cuando la necesites."
                icon={<Icon name="lock" className="size-7" />}
                action={
                  <Button onClick={() => setScreen("plans")}>Ver planes</Button>
                }
              />
            ) : assistanceLimitReached ? (
              <StateMessage
                tone="error"
                title="HU-05 · Solicitar asistencia · Límite agotado"
                description={`Ya utilizaste las ${activePlan.assistances} incluidas en tu plan durante este periodo.`}
                icon={<Icon name="warning" className="size-7" />}
                action={
                  <Button onClick={() => setScreen("plans")}>
                    Cambiar de plan
                  </Button>
                }
              />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {FAILURE_TYPES.map((failure) => (
                    <Button
                      key={failure.id}
                      variant="secondary"
                      onClick={() => setSelectedFailure(failure.id)}
                      aria-pressed={selectedFailure === failure.id}
                      className={`min-h-36 flex-col items-start justify-start gap-0 rounded-2xl p-4 text-left ${
                        selectedFailure === failure.id
                          ? "border-alert bg-alert-dim/60"
                          : "border-border bg-surface"
                      }`}
                    >
                      <span
                        className={`grid size-11 place-items-center rounded-xl ${
                          selectedFailure === failure.id
                            ? "bg-alert text-white"
                            : "bg-surface-2 text-muted"
                        }`}
                      >
                        <Icon name={failure.icon} className="size-6" />
                      </span>
                      <span className="mt-4 block font-display text-xl font-bold uppercase tracking-wide">
                        {failure.label}
                      </span>
                      <span className="mt-1 block text-xs font-normal leading-relaxed text-muted">
                        {failure.detail}
                      </span>
                    </Button>
                  ))}
                </div>

                <div className="mt-7 flex items-end justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-muted">
                      Tu ubicación
                    </p>
                    <p className="font-display text-2xl font-bold uppercase tracking-wide">
                      Punto de atención
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    className="px-2 text-xs"
                    onClick={() =>
                      setLocationAvailable((available) => !available)
                    }
                  >
                    {locationAvailable ? "No es correcta" : "Usar GPS"}
                  </Button>
                </div>

                <div className="mt-3">
                  {locationAvailable ? (
                    <SimulatedMap />
                  ) : (
                    <div className="grid gap-4">
                      <Alert
                        title="Ubicación no disponible"
                        tone="warning"
                        icon={<Icon name="warning" />}
                      >
                        Activa la ubicación de tu dispositivo o ingresa una
                        dirección manualmente.
                      </Alert>
                      <Input
                        label="Dirección o punto de referencia"
                        value={manualLocation}
                        onChange={(event) =>
                          setManualLocation(event.target.value)
                        }
                        placeholder="Ej. Calle 10 con carrera 34, Medellín"
                      />
                    </div>
                  )}
                </div>

                <Button
                  variant="emergency"
                  fullWidth
                  className="mt-5"
                  disabled={
                    !selectedFailure ||
                    (!locationAvailable && !manualLocation.trim())
                  }
                  onClick={requestAssistance}
                >
                  Solicitar ayuda
                </Button>
                {assistanceError && (
                  <FieldError>{assistanceError}</FieldError>
                )}
                <p className="mt-3 text-center text-xs text-muted">
                  Te conectaremos con el técnico disponible más cercano.
                </p>
              </>
            )}
          </div>
        )}

        {screen === "searching" && (
          <div className="flex min-h-[75vh] flex-col">
            <ScreenHeader
              story="HU-06 · Asignación del técnico más cercano · Búsqueda y asignación"
              title={
                searchStage === "assigned"
                  ? "Técnico asignado"
                  : "Buscando técnico cercano"
              }
              description={activeRequest?.type ?? selectedFailure}
            />

            {searchStage !== "assigned" ? (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <div className="relative grid size-36 place-items-center">
                  <span className="absolute inset-0 animate-ping rounded-full border border-alert/20 bg-alert/5" />
                  <span className="absolute inset-5 animate-pulse rounded-full border border-alert/40 bg-alert/10" />
                  <span className="relative grid size-20 place-items-center rounded-full bg-alert text-white shadow-xl shadow-alert/20">
                    <Icon name="bike" className="size-10" />
                  </span>
                </div>
                <p className="mt-8 font-display text-2xl font-bold uppercase tracking-wide">
                  {searchStage === "nearby"
                    ? "Consultando disponibilidad"
                    : "Ampliando el radio de búsqueda"}
                </p>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
                  {searchStage === "nearby"
                    ? "Estamos contactando técnicos cercanos a tu ubicación."
                    : "Ningún técnico aceptó todavía. Buscaremos en una zona más amplia."}
                </p>
                {searchStage === "expanded" && (
                  <Alert
                    title="Seguimos buscando"
                    tone="warning"
                    className="mt-6 text-left"
                  >
                    Tu solicitud continúa activa y no necesitas volver a
                    enviarla.
                  </Alert>
                )}
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-center">
                <Card className="border-alert/40">
                  <div className="flex items-center gap-4">
                    <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-alert text-white">
                      <span className="font-display text-2xl font-extrabold">
                        {assignedTechnicianInitials}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-widest text-success">
                        Solicitud aceptada
                      </p>
                      <p className="mt-1 font-display text-2xl font-bold uppercase tracking-wide">
                        {assignedTechnicianName}
                      </p>
                      <p className="mt-1 text-sm text-muted">
                        {ASSIGNED_TECHNICIAN.specialty}
                      </p>
                      <p className="mt-2 text-xs text-subtle">
                        ★ {ASSIGNED_TECHNICIAN.rating} · Llega en
                        aproximadamente {eta} min
                      </p>
                    </div>
                  </div>
                </Card>
                <Button
                  fullWidth
                  className="mt-4"
                  onClick={() => setScreen("tracking")}
                >
                  Ver seguimiento
                </Button>
              </div>
            )}

            <Button
              fullWidth
              variant="ghost"
              className="mt-6 text-red-400 hover:text-red-300"
              onClick={() => setShowAssistanceCancel(true)}
            >
              Cancelar solicitud
            </Button>
            {searchStage !== "assigned" && (
              <Button
                fullWidth
                variant="ghost"
                className="mt-1 text-xs text-muted"
                onClick={switchToTechnicianAccess}
              >
                Probar esta solicitud desde la vista del técnico
              </Button>
            )}
          </div>
        )}

        {screen === "tracking" && (
          <div>
            <ScreenHeader
              story="HU-07 · Seguimiento del técnico · Estado del servicio"
              title={
                serviceStatus === "finished"
                  ? "Servicio finalizado"
                  : "Técnico en camino"
              }
              description={
                serviceStatus === "finished"
                  ? "La asistencia fue guardada en tu historial."
                  : `${assignedTechnicianName} se dirige a tu ubicación.`
              }
            />

            <div className="relative">
              <SimulatedMap showTechnician eta={eta} total={etaTotal} />
              {serviceStatus !== "finished" && (
                <div className="absolute right-3 top-3 rounded-xl border border-white/10 bg-ground/95 px-4 py-3 text-center shadow-lg">
                  <p className="text-[10px] uppercase tracking-widest text-muted">
                    Tiempo estimado
                  </p>
                  <p className="font-display text-3xl font-extrabold text-alert">
                    {serviceStatus === "arrived" ? "Llegó" : `${eta} min`}
                  </p>
                </div>
              )}
            </div>

            <Card className="mt-4">
              <div className="flex items-center gap-3">
                <span className="grid size-12 place-items-center rounded-xl bg-alert text-white">
                  <span className="font-display text-lg font-bold">
                    {assignedTechnicianInitials}
                  </span>
                </span>
                <div className="flex-1">
                  <p className="font-display text-xl font-bold uppercase tracking-wide">
                    {assignedTechnicianName}
                  </p>
                  <p className="text-xs text-muted">
                    {ASSIGNED_TECHNICIAN.specialty}
                  </p>
                </div>
                <span className="text-xs font-semibold text-success">
                  ★ {ASSIGNED_TECHNICIAN.rating}
                </span>
              </div>
            </Card>

            <div className="mt-6">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                Estado del servicio
              </p>
              <div className="grid grid-cols-4 gap-1">
                {[
                  ["assigned", "Asignado"],
                  ["en_route", "En camino"],
                  ["arrived", "Llegó"],
                  ["finished", "Finalizado"],
                ].map(([status, label], index) => {
                  const order = ["assigned", "en_route", "arrived", "finished"]
                  const currentIndex = order.indexOf(serviceStatus)
                  const complete = index <= currentIndex
                  return (
                    <div key={status} className="text-center">
                      <div
                        className={`mx-auto grid size-8 place-items-center rounded-full border ${
                          complete
                            ? "border-alert bg-alert text-white"
                            : "border-border bg-surface text-muted"
                        }`}
                      >
                        {complete ? (
                          <Icon name="check" className="size-4" />
                        ) : (
                          <span className="text-xs">{index + 1}</span>
                        )}
                      </div>
                      <p
                        className={`mt-2 text-[10px] ${
                          complete ? "text-text" : "text-muted"
                        }`}
                      >
                        {label}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>

            {serviceStatus === "finished" ? (
              <div className="mt-7 grid gap-3">
                <Alert
                  title="Asistencia completada"
                  tone="success"
                  icon={<Icon name="check" />}
                >
                  Guardamos este servicio en tu historial.
                </Alert>
                <Button
                  fullWidth
                  onClick={() => {
                    setActiveRequestId(null)
                    setScreen("dashboard")
                  }}
                >
                  Volver al panel
                </Button>
                <Button
                  fullWidth
                  variant="secondary"
                  onClick={() => setScreen("history")}
                >
                  Ver historial
                </Button>
              </div>
            ) : (
              <Button
                fullWidth
                variant="ghost"
                className="mt-8 text-red-400 hover:text-red-300"
                onClick={() => setShowAssistanceCancel(true)}
              >
                Cancelar
              </Button>
            )}
          </div>
        )}

        {screen === "plans" && (
          <div>
            <ScreenHeader
              story="HU-03 · Elegir y pagar un plan de suscripción · Elegir plan"
              title="Elige tu cobertura"
              description="Planes mensuales sin permanencia. Cambia o cancela cuando quieras."
              onBack={() =>
                setScreen(activePlan ? "subscription" : "dashboard")
              }
            />
            <div className="grid gap-4">
              {PLANS.map((plan) => (
                <Card
                  key={plan.id}
                  className={
                    plan.featured ? "relative border-alert/60" : "relative"
                  }
                >
                  {plan.featured && (
                    <span className="absolute right-4 top-0 -translate-y-1/2 rounded-full bg-alert px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                      Más elegido
                    </span>
                  )}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-3xl font-extrabold uppercase tracking-wide">
                        {plan.name}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        {plan.description}
                      </p>
                    </div>
                    {activePlanId === plan.id && (
                      <span className="rounded-full bg-success-dim px-2 py-1 text-[10px] font-bold uppercase text-green-400">
                        Activo
                      </span>
                    )}
                  </div>
                  <div className="mt-5 flex items-baseline gap-1">
                    <span className="font-display text-4xl font-extrabold">
                      {formatCop(plan.price)}
                    </span>
                    <span className="text-xs text-muted">/ mes</span>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-ground p-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-muted">
                        Vehículos
                      </p>
                      <p className="mt-1 text-sm font-semibold">
                        Hasta {plan.vehicles}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-muted">
                        Asistencias
                      </p>
                      <p className="mt-1 text-sm font-semibold">
                        {plan.assistances}
                      </p>
                    </div>
                  </div>
                  <ul className="mt-5 grid gap-3">
                    {(Object.keys(FEATURE_LABELS) as FeatureId[]).map(
                      (feature) => (
                        <li
                          key={feature}
                          className={`flex items-center gap-2 text-sm ${
                            plan.features[feature]
                              ? "text-subtle"
                              : "text-muted line-through"
                          }`}
                        >
                          <Icon
                            name={plan.features[feature] ? "check" : "lock"}
                            className={`size-4 ${
                              plan.features[feature]
                                ? "text-success"
                                : "text-muted"
                            }`}
                          />
                          {FEATURE_LABELS[feature]}
                        </li>
                      ),
                    )}
                  </ul>
                  <Button
                    fullWidth
                    variant={plan.featured ? "primary" : "secondary"}
                    className="mt-5"
                    onClick={() => choosePlan(plan.id)}
                  >
                    {activePlanId === plan.id
                      ? "Plan actual"
                      : activePlan
                        ? `Cambiar a ${plan.name}`
                        : `Elegir ${plan.name}`}
                  </Button>
                </Card>
              ))}
            </div>
          </div>
        )}

        {screen === "checkout" && (
          <div>
            <ScreenHeader
              story="HU-03 · Elegir y pagar un plan de suscripción · Pago"
              title="Confirma tu plan"
              description="Tu información está protegida. Este pago es una simulación."
              onBack={() => setScreen("plans")}
            />
            <Card>
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div>
                  <p className="text-xs uppercase tracking-widest text-muted">
                    Resumen
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold uppercase">
                    Plan {selectedPlan.name}
                  </p>
                </div>
                <p className="font-display text-2xl font-bold text-alert">
                  {formatCop(selectedPlan.price)}
                </p>
              </div>
              <div className="mt-4 flex justify-between text-sm">
                <span className="text-muted">Renovación</span>
                <span>Mensual</span>
              </div>
              <div className="mt-2 flex justify-between text-sm">
                <span className="text-muted">Total de hoy</span>
                <span className="font-semibold">
                  {formatCop(selectedPlan.price)}
                </span>
              </div>
            </Card>

            <form className="mt-5 grid gap-4" onSubmit={submitPayment}>
              <Input
                label="Nombre en la tarjeta"
                name="cardholder"
                defaultValue={userName}
                required
              />
              <Input
                label="Número de tarjeta"
                name="cardNumber"
                inputMode="numeric"
                defaultValue="4242 4242 4242 4242"
                required
                hint="Usa una tarjeta terminada en 0000 para simular un rechazo."
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Vencimiento"
                  name="expiry"
                  placeholder="MM/AA"
                  defaultValue="12/28"
                  required
                />
                <Input
                  label="CVV"
                  name="cvv"
                  inputMode="numeric"
                  type="password"
                  defaultValue="123"
                  required
                />
              </div>
              <Alert
                title="Pago seguro"
                icon={<Icon name="lock" />}
                className="mt-1"
              >
                No se realizará ningún cobro real.
              </Alert>
              <Button type="submit" fullWidth icon={<Icon name="card" />}>
                Pagar {formatCop(selectedPlan.price)}
              </Button>
            </form>
          </div>
        )}

        {screen === "payment-result" && (
          <div className="min-h-[70vh] pt-4">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.16em] text-alert">
              HU-03 · Elegir y pagar un plan de suscripción · Confirmación de pago
            </p>
            {paymentStatus === "success" ? (
              <StateMessage
                title="HU-03 · Elegir y pagar un plan de suscripción · Pago exitoso"
                description={`Tu plan ${activePlan?.name} ya está activo. Todos sus beneficios están disponibles en tu cuenta.`}
                icon={<Icon name="check" className="size-7" />}
                action={
                  <Button onClick={() => setScreen("dashboard")}>
                    Ir al panel principal
                  </Button>
                }
              />
            ) : (
              <StateMessage
                tone="error"
                title="HU-03 · Elegir y pagar un plan de suscripción · Pago rechazado"
                description="Tu banco no autorizó la transacción. Verifica los datos o intenta con otro medio de pago."
                icon={<Icon name="warning" className="size-7" />}
                action={
                  <Button
                    variant="emergency"
                    onClick={() => setScreen("checkout")}
                  >
                    Reintentar
                  </Button>
                }
              />
            )}
          </div>
        )}

        {screen === "subscription" && (
          <div>
            <ScreenHeader
              story="HU-04 · Gestionar plan de suscripción · Mi suscripción"
              title="Mi suscripción"
              description="Consulta tu cobertura, fecha de renovación y opciones del plan."
            />
            {planChangeNotice && (
              <Alert
                title={
                  planChangeNotice.tone === "success"
                    ? "Cambio de plan"
                    : "No se cambió el plan"
                }
                tone={planChangeNotice.tone}
                className="mb-4"
              >
                {planChangeNotice.text}
              </Alert>
            )}
            {activePlan ? (
              <>
                <Card className="border-alert/40">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-widest text-alert">
                        Plan actual
                      </p>
                      <p className="mt-1 font-display text-4xl font-extrabold uppercase tracking-wide">
                        {activePlan.name}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${
                        cancelAtPeriodEnd
                          ? "bg-alert-dim text-alert"
                          : "bg-success-dim text-green-400"
                      }`}
                    >
                      {cancelAtPeriodEnd ? "Cancelación programada" : "Activo"}
                    </span>
                  </div>
                  <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl bg-ground p-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-muted">
                        {cancelAtPeriodEnd
                          ? "Acceso hasta"
                          : "Próxima renovación"}
                      </p>
                      <p className="mt-1 text-sm font-semibold">
                        {renewalDate}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-muted">
                        Valor mensual
                      </p>
                      <p className="mt-1 text-sm font-semibold">
                        {formatCop(activePlan.price)}
                      </p>
                    </div>
                  </div>
                  {cancelAtPeriodEnd && (
                    <Alert
                      title="Cancelación confirmada"
                      tone="warning"
                      className="mt-4"
                    >
                      Mantendrás el acceso hasta {renewalDate}.
                    </Alert>
                  )}
                </Card>
                <div className="mt-5 grid gap-3">
                  {!cancelAtPeriodEnd && (
                    <Button fullWidth onClick={() => setScreen("plans")}>
                      Cambiar de plan
                    </Button>
                  )}
                  <Button
                    fullWidth
                    variant="ghost"
                    className="text-red-400 hover:text-red-300"
                    disabled={cancelAtPeriodEnd}
                    onClick={() => setShowCancelModal(true)}
                  >
                    Cancelar suscripción
                  </Button>
                </div>
              </>
            ) : (
              <StateMessage
                title="HU-04 · Gestionar plan de suscripción · Sin plan"
                description="Elige la cobertura que se adapte a tus recorridos y vehículos."
                icon={<Icon name="spark" className="size-7" />}
                action={
                  <Button onClick={() => setScreen("plans")}>
                    Comparar planes
                  </Button>
                }
              />
            )}
            <div className="mt-8 border-t border-border pt-4">
              <Button
                fullWidth
                variant="ghost"
                className="text-red-400 hover:text-red-300"
                onClick={logout}
              >
                Cerrar sesión
              </Button>
            </div>
          </div>
        )}

        {screen === "history" && (
          <div>
            <ScreenHeader
              story="HU-13 · Historial de mantenimientos · Historial"
              title="Historial de servicios"
              description="Aquí aparecerán los mantenimientos y asistencias de tus vehículos."
              onBack={() => setScreen("dashboard")}
            />
            {flashMessage && (
              <Alert title="Registro exitoso" tone="success" className="mb-4">
                {flashMessage}
              </Alert>
            )}
            <Button
              fullWidth
              className="mb-6 min-h-16 justify-between rounded-2xl px-5 text-left"
              onClick={() => setScreen("maintenance-form")}
            >
              <span>
                <span className="block font-display text-xl font-bold uppercase tracking-wide">
                  Registrar mantenimiento
                </span>
                <span className="block text-xs font-normal opacity-80">
                  Añadir al historial y reprogramar alertas
                </span>
              </span>
              <Icon name="spark" className="size-5" />
            </Button>
            {currentUser?.history.length ? (
              <div className="grid gap-3">
                {currentUser.history.map((service) => (
                  <Card key={service.id}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-xl font-bold uppercase tracking-wide text-text">
                          {service.title}
                        </p>
                        <p className="mt-1 text-sm text-muted">
                          {service.vehicle}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase ${
                          service.status === "Finalizado"
                            ? "bg-success-dim text-green-400"
                            : "bg-emergency-dim text-red-300"
                        }`}
                      >
                        {service.status}
                      </span>
                    </div>
                    <div className="mt-4 border-t border-border pt-3">
                      <p className="text-xs text-subtle">{service.location}</p>
                      <p className="mt-1 text-xs text-muted">{service.date}</p>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <StateMessage
                title="HU-13 · Historial de mantenimientos · Historial vacío"
                description="Cuando completes un mantenimiento o una asistencia, lo verás reflejado en este historial."
                icon={<Icon name="card" className="size-7" />}
              />
            )}
          </div>
        )}

        {screen === "maintenance-alerts" && (
          <div>
            <ScreenHeader
              story="HU-12 · Alertas de mantenimiento por kilometraje o tiempo · Alertas"
              title="Mantenimientos"
              description="Programa y gestiona las alertas preventivas por kilometraje o fecha."
              onBack={() => setScreen("dashboard")}
            />
            {flashMessage && (
              <Alert title="Actualización" tone="success" className="mb-4">
                {flashMessage}
              </Alert>
            )}

            {currentUser?.maintenanceAlerts.some((a) => {
              const v = vehicles.find((v) => v.id === a.vehicleId)
              return v && a.triggerKm && a.triggerKm - v.mileage <= 500
            }) && (
              <Alert
                title="Mantenimiento próximo"
                tone="warning"
                icon={<Icon name="warning" />}
                className="mb-4"
              >
                Tienes alertas que requieren tu atención en los próximos 500 km.
              </Alert>
            )}

            {currentUser?.maintenanceAlerts.length ? (
              <div className="grid gap-3">
                {currentUser.maintenanceAlerts.map((alert) => {
                  const vehicle = vehicles.find((v) => v.id === alert.vehicleId)
                  if (!vehicle) return null
                  const isKm = Boolean(alert.triggerKm)
                  const remainingKm =
                    isKm && alert.triggerKm
                      ? alert.triggerKm - vehicle.mileage
                      : null
                  const urgent =
                    isKm && remainingKm !== null && remainingKm <= 500

                  return (
                    <Card
                      key={alert.id}
                      className={
                        urgent ? "border-alert/50 bg-alert-dim/10" : ""
                      }
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-display text-xl font-bold uppercase tracking-wide text-text">
                            {alert.title}
                          </p>
                          <p className="mt-1 text-sm text-muted">
                            {vehicle.brand} {vehicle.model} · {vehicle.plate}
                          </p>
                        </div>
                        {urgent && (
                          <span className="rounded-full bg-emergency-dim px-2 py-1 text-[10px] font-bold uppercase text-red-300">
                            Próximo
                          </span>
                        )}
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                        <p className="text-xs text-subtle">
                          {isKm ? "Por kilometraje" : "Por fecha"}
                        </p>
                        <p
                          className={`text-sm font-semibold ${
                            urgent ? "text-alert" : "text-text"
                          }`}
                        >
                          {isKm
                            ? `A los ${alert.triggerKm?.toLocaleString("es-CO")} km`
                            : alert.triggerDate}
                        </p>
                      </div>
                      {isKm && remainingKm !== null && (
                        <p className="mt-1 text-right text-xs text-muted">
                          Faltan aprox.{" "}
                          {remainingKm > 0
                            ? remainingKm.toLocaleString("es-CO")
                            : 0}{" "}
                          km
                        </p>
                      )}
                    </Card>
                  )
                })}
              </div>
            ) : (
              <StateMessage
                title="HU-12 · Alertas de mantenimiento por kilometraje o tiempo · Sin alertas"
                description="Programa avisos para tus próximos mantenimientos."
                icon={<Icon name="spark" className="size-7" />}
              />
            )}

            <Button
              fullWidth
              className="mt-6"
              onClick={() => setScreen("maintenance-alert-form")}
            >
              Programar alerta
            </Button>
          </div>
        )}

        {screen === "maintenance-alert-form" && (
          <div>
            <ScreenHeader
              story="HU-12 · Alertas de mantenimiento por kilometraje o tiempo · Nueva alerta"
              title="Nueva alerta"
              description="Añade un recordatorio de mantenimiento preventivo."
              onBack={() => setScreen("maintenance-alerts")}
            />
            {vehicles.length === 0 ? (
              <StateMessage
                tone="error"
                title="HU-12 · Alertas de mantenimiento por kilometraje o tiempo · Sin vehículos"
                description="Registra al menos un vehículo para poder programar alertas."
                action={
                  <Button onClick={() => setScreen("vehicle-form")}>
                    Registrar vehículo
                  </Button>
                }
              />
            ) : (
              <form className="grid gap-4" onSubmit={submitMaintenanceAlert}>
                <label className="grid gap-2 text-sm font-medium text-text">
                  Vehículo{" "}
                  <span className="ml-1 text-emergency" aria-hidden="true">
                    *
                  </span>
                  <select
                    name="vehicleId"
                    className="min-h-11 w-full rounded-xl border border-border bg-surface px-4 py-3 text-base text-text focus:border-alert"
                    required
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.brand} {v.model} ({v.plate}) -{" "}
                        {v.mileage.toLocaleString("es-CO")} km
                      </option>
                    ))}
                  </select>
                </label>
                <Input
                  label="Tipo de mantenimiento"
                  name="title"
                  placeholder="Ej. Cambio de aceite, llantas..."
                  required
                />
                <Input
                  label="Programar a los (km)"
                  name="triggerKm"
                  type="number"
                  min={0}
                  hint="Opcional si eliges fecha."
                />
                <Input
                  label="Programar para (fecha)"
                  name="triggerDate"
                  type="date"
                  hint="Opcional si eliges kilometraje."
                />
                <Button type="submit" fullWidth className="mt-2">
                  Guardar alerta
                </Button>
              </form>
            )}
          </div>
        )}

        {screen === "maintenance-form" && (
          <div>
            <ScreenHeader
              story="HU-13 · Historial de mantenimientos · Registrar mantenimiento"
              title="Nuevo registro"
              description="Registra un servicio y el sistema actualizará tus próximas alertas."
              onBack={() => setScreen("history")}
            />
            {vehicles.length === 0 ? (
              <StateMessage
                tone="error"
                title="HU-13 · Historial de mantenimientos · Sin vehículos"
                description="Registra al menos un vehículo para llevar su historial."
                action={
                  <Button onClick={() => setScreen("vehicle-form")}>
                    Registrar vehículo
                  </Button>
                }
              />
            ) : (
              <form className="grid gap-4" onSubmit={submitMaintenanceRecord}>
                <label className="grid gap-2 text-sm font-medium text-text">
                  Vehículo{" "}
                  <span className="ml-1 text-emergency" aria-hidden="true">
                    *
                  </span>
                  <select
                    name="vehicleId"
                    className="min-h-11 w-full rounded-xl border border-border bg-surface px-4 py-3 text-base text-text focus:border-alert"
                    required
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.brand} {v.model} ({v.plate})
                      </option>
                    ))}
                  </select>
                </label>
                <Input
                  label="Tipo de servicio"
                  name="title"
                  placeholder="Ej. Cambio de aceite y filtros"
                  required
                />
                <Input
                  label="Fecha del servicio"
                  name="date"
                  type="date"
                  required
                  defaultValue={new Date().toISOString().split("T")[0]}
                />
                <Input
                  label="Kilometraje al momento"
                  name="mileage"
                  type="number"
                  min={0}
                  required
                  hint="Actualizará el kilometraje actual del vehículo."
                />
                <Button type="submit" fullWidth className="mt-2">
                  Guardar en el historial
                </Button>
              </form>
            )}
          </div>
        )}

        {screen === "pico-y-placa" && (
          <div>
            <ScreenHeader
              story="HU-14 · Consultar pico y placa y novedades viales · Consulta"
              title="Pico y Placa"
              description="Restricciones de movilidad y novedades viales de hoy."
              onBack={() => setScreen("dashboard")}
            />
            {vehicles.length === 0 ? (
              <StateMessage
                title="HU-14 · Consultar pico y placa y novedades viales · Sin vehículos"
                description="Registra una moto para conocer sus restricciones de Pico y Placa."
                action={
                  <Button onClick={() => setScreen("vehicle-form")}>
                    Registrar vehículo
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-4">
                {vehicles.map((vehicle) => {
                  const picoInfo = vial?.picoPlaca.find(
                    (item) => item.vehicleId === vehicle.id,
                  )
                  const isRestricted = picoInfo?.restricted ?? false
                  return (
                    <Card
                      key={vehicle.id}
                      className={
                        isRestricted
                          ? "border-emergency/40 bg-emergency-dim/10"
                          : ""
                      }
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-display text-2xl font-bold uppercase tracking-wide">
                            {vehicle.plate}
                          </p>
                          <p className="text-sm text-muted">
                            {vehicle.brand} {vehicle.model}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
                            isRestricted
                              ? "bg-emergency-dim text-red-300"
                              : "bg-success-dim text-green-400"
                          }`}
                        >
                          {isRestricted ? "Restricción hoy" : "Sin restricción"}
                        </span>
                      </div>
                      {isRestricted && (
                        <div className="mt-3 border-t border-emergency/20 pt-3">
                          <p className="text-xs text-red-200">
                            Horario de restricción: {picoInfo?.schedule}
                          </p>
                        </div>
                      )}
                    </Card>
                  )
                })}
              </div>
            )}

            <div className="mt-8">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-alert">
                Novedades en vía
              </p>
              <div className="grid gap-3">
                {vialError && <FieldError>{vialError}</FieldError>}
                {vial && vial.news.length === 0 && (
                  <p className="text-sm text-muted">
                    No hay novedades reportadas en este momento.
                  </p>
                )}
                {vial?.news.map((item) => (
                  <Card key={item.id}>
                    <div className="flex gap-3">
                      <span
                        className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg ${
                          item.severe
                            ? "bg-emergency-dim text-red-300"
                            : "bg-alert-dim text-orange-200"
                        }`}
                      >
                        <Icon name="warning" className="size-4" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-text">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted">
                          {item.description}
                        </p>
                        <p className="mt-2 text-[10px] uppercase tracking-wider text-subtle">
                          {item.updated}
                        </p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {(isAuthenticated ||
        currentTechnician ||
        currentWorkshop ||
        documentationMode) && (
        <Button
          variant="secondary"
          className="fixed bottom-24 right-4 z-40 min-h-0 rounded-full px-3 py-2 text-xs shadow-lg md:bottom-4"
          onClick={() => setShowDemoMenu(true)}
        >
          Modo demo
          {documentationMode && (
            <span className="size-2 rounded-full bg-alert" aria-hidden="true" />
          )}
        </Button>
      )}

      {documentationMode && screen !== "story-index" && (
        <div
          className="fixed right-3 top-3 z-30 max-w-72 rounded-lg border border-alert/30 bg-ground/90 px-3 py-2 text-right text-xs font-semibold text-orange-200 shadow-lg backdrop-blur"
          title={`${currentStory.id} · ${currentStory.name}`}
        >
          {currentStory.id} · {currentStory.name}
        </div>
      )}

      {isAuthenticated &&
        !["searching", "tracking", "story-index"].includes(screen) && (
        <BottomNavigation
          items={navItems}
          activeId={navigationId}
          onChange={(id) => {
            if (id === "home") setScreen("dashboard")
            if (id === "vehicles") setScreen("vehicles")
            if (id === "account") setScreen("subscription")
          }}
        />
      )}

      <Modal
        open={showDemoMenu}
        title="Modo demo"
        onClose={() => setShowDemoMenu(false)}
      >
        <div className="grid gap-3">
          <Button
            fullWidth
            variant={documentationMode ? "primary" : "secondary"}
            onClick={() => setDocumentationMode((active) => !active)}
          >
            Modo documentación: {documentationMode ? "activado" : "desactivado"}
          </Button>
          <Button
            fullWidth
            variant="secondary"
            onClick={() => {
              setDocumentationMode(true)
              setShowDemoMenu(false)
              setScreen("story-index")
            }}
          >
            Índice de historias de usuario
          </Button>
          <Button
            fullWidth
            variant="ghost"
            className="text-red-400 hover:text-red-300"
            onClick={() => {
              setShowDemoMenu(false)
              logout()
            }}
          >
            Salir del modo demo
          </Button>
        </div>
      </Modal>

      <Modal
        open={Boolean(lockedFeature)}
        title="HU-04 · Gestionar plan de suscripción · Beneficio no incluido"
        onClose={() => setLockedFeature(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setLockedFeature(null)}>
              Ahora no
            </Button>
            <Button
              onClick={() => {
                setLockedFeature(null)
                setScreen("plans")
              }}
            >
              Cambiar de plan
            </Button>
          </>
        }
      >
        {lockedFeature
          ? `${FEATURE_LABELS[lockedFeature]} no está disponible en tu cobertura actual. Compara los planes para desbloquearla.`
          : ""}
      </Modal>

      <Modal
        open={Boolean(changeTarget)}
        title="HU-04 · Gestionar plan de suscripción · Confirmar cambio de plan"
        onClose={() => setChangeTarget(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setChangeTarget(null)}>
              Conservar plan
            </Button>
            <Button
              onClick={() => {
                void confirmPlanChange()
              }}
            >
              {changeCharge > 0
                ? `Confirmar y pagar ${formatCop(changeCharge)}`
                : "Confirmar cambio"}
            </Button>
          </>
        }
      >
        Cambiarás del plan {activePlan?.name} al plan{" "}
        {PLANS.find((plan) => plan.id === changeTarget)?.name}. La nueva
        cobertura se activará de inmediato.
        {changeCharge > 0 && activePlan && changeTargetPlan && (
          <div className="mt-4 rounded-xl bg-ground p-4 text-sm">
            <p>
              Plan actual: <strong>{activePlan.name}</strong> (
              {formatCop(activePlan.price)})
            </p>
            <p className="mt-1">
              Nuevo plan: <strong>{changeTargetPlan.name}</strong> (
              {formatCop(changeTargetPlan.price)})
            </p>
            <p className="mt-3 font-semibold text-alert">
              Pago adicional: {formatCop(changeCharge)}
            </p>
            <p className="mt-2 text-xs text-muted">
              Pagarás únicamente la diferencia entre ambos planes, sin
              prorrateo por días. El cobro se realizará al confirmar el
              cambio.
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={showCancelModal}
        title="HU-04 · Gestionar plan de suscripción · Cancelar suscripción"
        onClose={() => setShowCancelModal(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowCancelModal(false)}>
              Conservar plan
            </Button>
            <Button
              variant="emergency"
              onClick={() => {
                void confirmCancelSubscription()
              }}
            >
              Sí, cancelar
            </Button>
          </>
        }
      >
        No tendrás más cobros. Mantendrás el acceso hasta {renewalDate}.
      </Modal>

      <Modal
        open={showAssistanceCancel}
        title="HU-08 · Cancelar solicitud de asistencia · Confirmación de cancelación"
        onClose={() => setShowAssistanceCancel(false)}
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setShowAssistanceCancel(false)}
            >
              Continuar esperando
            </Button>
            <Button variant="emergency" onClick={cancelAssistance}>
              Sí, cancelar
            </Button>
          </>
        }
      >
        {["assigned", "en_route", "arrived"].includes(serviceStatus)
          ? "El técnico ya fue asignado y recibirá una notificación de la cancelación."
          : "Detendremos la búsqueda de un técnico para esta solicitud."}
      </Modal>
    </div>
  )
}
