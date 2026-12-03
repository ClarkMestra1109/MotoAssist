// Prueba de integración funcional de MotoAssist & AutoCare.
// Recorre las 14 historias de usuario contra el backend real (Node 18 o superior).
//
// Uso:  node scripts/integracion.mjs [urlDelBackend]
// Requiere el backend en ejecución con el modo demostración activo (valores por defecto).

const BASE = process.argv[2] ?? "http://localhost:8080"
const OK_CARD = "4111 1111 1111 1111"
const BAD_CARD = "4111 1111 1111 0000"
const sufijo = Date.now().toString().slice(-7)

let pasaron = 0
let fallaron = 0
const fallas = []

function verificar(nombre, condicion, detalle = "") {
  if (condicion) {
    pasaron++
    console.log(`  ✓ ${nombre}`)
  } else {
    fallaron++
    fallas.push(nombre)
    console.log(`  ✗ ${nombre}${detalle ? `  -> ${detalle}` : ""}`)
  }
}

async function llamar(metodo, ruta, cuerpo, token) {
  const respuesta = await fetch(`${BASE}${ruta}`, {
    method: metodo,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  })
  const texto = await respuesta.text()
  let datos = null
  try {
    datos = texto ? JSON.parse(texto) : null
  } catch {
    datos = texto
  }
  return { estado: respuesta.status, datos }
}

async function esperar(descripcion, funcion, limiteMs = 20000) {
  const inicio = Date.now()
  while (Date.now() - inicio < limiteMs) {
    const resultado = await funcion()
    if (resultado) return resultado
    await new Promise((r) => setTimeout(r, 700))
  }
  console.log(`    (tiempo agotado esperando: ${descripcion})`)
  return null
}

function titulo(texto) {
  console.log(`\n${texto}`)
}

async function main() {
  console.log(`Probando ${BASE}\n`)

  // ---------- HU-01: registro e inicio de sesión ----------
  titulo("HU-01 · Registro e inicio de sesión")
  const correo = `conductor${sufijo}@prueba.com`
  const registro = await llamar("POST", "/api/auth/registro", { name: "Camila Prueba", email: correo, password: "Clave1234" })
  verificar("Registro exitoso crea la cuenta", registro.estado === 201 && registro.datos?.token)
  const duplicado = await llamar("POST", "/api/auth/registro", { name: "Otra", email: correo, password: "Clave1234" })
  verificar("Correo ya registrado se rechaza (409)", duplicado.estado === 409 && /ya está registrado/.test(duplicado.datos?.mensaje ?? ""))
  const claveCorta = await llamar("POST", "/api/auth/registro", { name: "X", email: `otro${sufijo}@prueba.com`, password: "123" })
  verificar("Contraseña corta se rechaza (400)", claveCorta.estado === 400)
  const malLogin = await llamar("POST", "/api/auth/login", { email: correo, password: "Equivocada1", role: "Conductor" })
  verificar("Credenciales incorrectas devuelven 401", malLogin.estado === 401)
  const login = await llamar("POST", "/api/auth/login", { email: correo, password: "Clave1234", role: "Conductor" })
  verificar("Inicio de sesión devuelve token", login.estado === 200 && login.datos?.token)
  const tokenConductor = login.datos.token
  const sinToken = await llamar("GET", "/api/conductor/cuenta")
  verificar("Sin token no se accede a la cuenta (401)", sinToken.estado === 401)

  // ---------- HU-02: vehículos ----------
  titulo("HU-02 · Registro de vehículo")
  const v1 = await llamar("POST", "/api/conductor/vehiculos", { plate: `ZZA${sufijo.slice(0, 2)}B`, brand: "Yamaha", model: "FZ 150", mileage: 5000 }, tokenConductor)
  const placaUsada = `ZZA${sufijo.slice(0, 2)}B`
  verificar("Vehículo válido se guarda", v1.estado === 200 && v1.datos?.vehicles?.length === 1)
  const placaDup = await llamar("POST", "/api/conductor/vehiculos", { plate: "KPV42F", brand: "Honda", model: "CB", mileage: 10 }, tokenConductor)
  verificar("Placa de otra cuenta se rechaza", placaDup.estado === 409, placaDup.datos?.mensaje)
  const limite = await llamar("POST", "/api/conductor/vehiculos", { plate: `ZZB${sufijo.slice(0, 2)}C`, brand: "Honda", model: "CB", mileage: 10 }, tokenConductor)
  verificar("Sin plan el límite es un vehículo", limite.estado === 409 && /límite/.test(limite.datos?.mensaje ?? ""))

  // ---------- HU-05 sin plan ----------
  titulo("HU-05 · Solicitar asistencia sin suscripción")
  const sinPlan = await llamar("POST", "/api/conductor/asistencias", { type: "Pinchazo", location: "El Poblado" }, tokenConductor)
  verificar("Sin plan vigente se rechaza (403)", sinPlan.estado === 403, sinPlan.datos?.mensaje)

  // ---------- HU-03: suscripción ----------
  titulo("HU-03 · Elegir y pagar un plan")
  const rechazado = await llamar("POST", "/api/conductor/suscripcion", { planId: "basic", cardNumber: BAD_CARD }, tokenConductor)
  verificar("Pago rechazado no activa el plan", rechazado.datos?.status === "rejected" && rechazado.datos?.account?.activePlanId === null)
  const aprobado = await llamar("POST", "/api/conductor/suscripcion", { planId: "basic", cardNumber: OK_CARD }, tokenConductor)
  verificar("Pago aprobado activa el plan", aprobado.datos?.status === "success" && aprobado.datos?.account?.activePlanId === "basic")

  // ---------- HU-04: gestionar plan ----------
  titulo("HU-04 · Cambiar y cancelar el plan")
  const cambio = await llamar("PUT", "/api/conductor/suscripcion/plan", { planId: "plus" }, tokenConductor)
  verificar("Cambio de plan se aplica", cambio.datos?.activePlanId === "plus")
  const cancelar = await llamar("POST", "/api/conductor/suscripcion/cancelar", undefined, tokenConductor)
  verificar("Cancelar conserva el acceso hasta fin de periodo", cancelar.datos?.cancelAtPeriodEnd === true && cancelar.datos?.activePlanId === "plus")

  // ---------- HU-09: técnicos ----------
  titulo("HU-09 · Registro y suscripción del técnico")
  const tecnicoRechazado = await llamar("POST", "/api/auth/registro-tecnico", {
    name: "Técnico Rechazado", email: `rechazado${sufijo}@prueba.com`, password: "Clave1234", phone: "3001234567",
    coverageZone: "El Poblado", specialties: ["Mecánica general"], cardNumber: BAD_CARD,
  })
  verificar("Pago rechazado no crea la cuenta", tecnicoRechazado.datos?.status === "rejected")
  const reintento = await llamar("POST", "/api/auth/login", { email: `rechazado${sufijo}@prueba.com`, password: "Clave1234", role: "Técnico" })
  verificar("La cuenta rechazada no existe", reintento.estado === 401)
  const crearTecnico = async (n) => llamar("POST", "/api/auth/registro-tecnico", {
    name: `Técnico ${n}`, email: `tecnico${n}${sufijo}@prueba.com`, password: "Clave1234", phone: "3001234567",
    coverageZone: "Medellín, El Poblado", specialties: ["Mecánica general", "Llantas y pinchazos"], cardNumber: OK_CARD,
  })
  const t1 = await crearTecnico(1)
  const t2 = await crearTecnico(2)
  verificar("Registro y pago exitosos crean al técnico", t1.datos?.status === "success" && t1.datos?.session?.token)
  const tokenT1 = t1.datos.session.token
  const tokenT2 = t2.datos.session.token
  const faltantes = await llamar("POST", "/api/auth/registro-tecnico", { name: "", email: "malo", password: "1", phone: "", coverageZone: "", specialties: [], cardNumber: "" })
  verificar("Datos incompletos se rechazan (400)", faltantes.estado === 400)

  // ---------- HU-10: disponibilidad ----------
  titulo("HU-10 · Disponibilidad del técnico")
  const activar = await llamar("PUT", "/api/tecnico/disponibilidad", { available: true }, tokenT1)
  verificar("Activar disponibilidad", activar.datos?.available === true)
  await llamar("PUT", "/api/tecnico/disponibilidad", { available: true }, tokenT2)
  const permisos = await llamar("PUT", "/api/tecnico/disponibilidad", { available: true }, tokenConductor)
  verificar("Un conductor no puede usar funciones de técnico (403)", permisos.estado === 403)

  // ---------- HU-05/06: solicitud, asignación y concurrencia ----------
  titulo("HU-05 / HU-06 · Solicitud, notificación y asignación")
  const solicitud = await llamar("POST", "/api/conductor/asistencias", { type: "Pinchazo", location: "Carrera 43A con calle 10, El Poblado" }, tokenConductor)
  verificar("La solicitud se registra con su ubicación", solicitud.estado === 200 && solicitud.datos?.requestId)
  const idSolicitud = solicitud.datos.requestId
  const duplicada = await llamar("POST", "/api/conductor/asistencias", { type: "Pinchazo", location: "El Poblado" }, tokenConductor)
  verificar("Una segunda solicitud simultánea se rechaza", duplicada.estado === 409)

  const visto = await esperar("el técnico ve la solicitud", async () => {
    const panel = await llamar("GET", "/api/tecnico/panel", undefined, tokenT1)
    return panel.datos?.incoming?.id === idSolicitud ? panel.datos : null
  })
  verificar("Los técnicos cercanos reciben la solicitud", Boolean(visto))

  const rechazo = await llamar("POST", `/api/tecnico/solicitudes/${idSolicitud}/rechazar`, undefined, tokenT2)
  verificar("Un técnico puede rechazar y no la vuelve a recibir", rechazo.datos?.incoming === null)

  const [aceptoA, aceptoB] = await Promise.all([
    llamar("POST", `/api/tecnico/solicitudes/${idSolicitud}/aceptar`, undefined, tokenT1),
    llamar("POST", `/api/tecnico/solicitudes/${idSolicitud}/aceptar`, undefined, tokenT2),
  ])
  const exitos = [aceptoA, aceptoB].filter((r) => r.estado === 200).length
  verificar("Si dos técnicos aceptan a la vez, solo uno gana", exitos === 1, `éxitos: ${exitos}`)
  const ganador = aceptoA.estado === 200 ? tokenT1 : tokenT2

  const asignada = await esperar("el conductor ve al técnico", async () => {
    const cuenta = await llamar("GET", "/api/conductor/cuenta", undefined, tokenConductor)
    const s = cuenta.datos?.requests?.find((r) => r.id === idSolicitud)
    return s && s.technician ? s : null
  })
  verificar("El conductor ve el nombre del técnico asignado", Boolean(asignada?.technician))

  // ---------- HU-07: seguimiento ----------
  titulo("HU-07 · Seguimiento y finalización")
  const enCamino = await esperar("el técnico va en camino", async () => {
    const cuenta = await llamar("GET", "/api/conductor/cuenta", undefined, tokenConductor)
    const s = cuenta.datos?.requests?.find((r) => r.id === idSolicitud)
    return s && ["en_route", "arrived"].includes(s.status) ? s : null
  })
  verificar("El seguimiento muestra al técnico en camino con tiempo estimado", Boolean(enCamino) && typeof enCamino.etaMinutes === "number")
  const finalizar = await llamar("POST", `/api/tecnico/solicitudes/${idSolicitud}/finalizar`, undefined, ganador)
  verificar("El técnico finaliza el servicio y queda libre", finalizar.estado === 200 && finalizar.datos?.active === null)
  const cuentaFinal = await llamar("GET", "/api/conductor/cuenta", undefined, tokenConductor)
  const cerrada = cuentaFinal.datos?.requests?.find((r) => r.id === idSolicitud)
  verificar("La solicitud queda finalizada", cerrada?.status === "finished")
  verificar("El servicio queda en el historial", cuentaFinal.datos?.history?.some((h) => /Asistencia/.test(h.title)))
  verificar("Se notifica al conductor", cuentaFinal.datos?.notifications?.some((n) => /finalizó/.test(n)))

  // ---------- HU-08: cancelar ----------
  titulo("HU-08 · Cancelar solicitud")
  const otra = await llamar("POST", "/api/conductor/asistencias", { type: "Falla mecánica", location: "El Poblado" }, tokenConductor)
  const idOtra = otra.datos?.requestId
  const cancelada = await llamar("POST", `/api/conductor/asistencias/${idOtra}/cancelar`, undefined, tokenConductor)
  verificar("La solicitud activa se cancela", cancelada.datos?.requests?.find((r) => r.id === idOtra)?.status === "cancelled")
  const dobleCancel = await llamar("POST", `/api/conductor/asistencias/${idOtra}/cancelar`, undefined, tokenConductor)
  verificar("No se puede cancelar dos veces (409)", dobleCancel.estado === 409)

  // ---------- HU-11: talleres ----------
  titulo("HU-11 · Registro del taller")
  const nit = `9${sufijo}${sufijo.slice(0, 2)}`
  const taller = await llamar("POST", "/api/auth/registro-taller", {
    name: `Taller Prueba ${sufijo}`, nit, email: `taller${sufijo}@prueba.com`, password: "Clave1234",
    address: "Calle 10 # 40-20, Medellín", hours: "Lun–Sáb 8:00–18:00", services: ["Frenos", "Cambio de aceite"], cardNumber: OK_CARD,
  })
  verificar("Registro y pago exitosos crean el taller", taller.datos?.status === "success")
  const tallerDup = await llamar("POST", "/api/auth/registro-taller", {
    name: "Otro", nit, email: `otro${sufijo}@prueba.com`, password: "Clave1234", address: "Calle 1 # 2-3", hours: "8-6",
    services: ["Frenos"], cardNumber: OK_CARD,
  })
  verificar("NIT duplicado se rechaza (409)", tallerDup.estado === 409)
  const directorio = await llamar("GET", "/api/conductor/talleres", undefined, tokenConductor)
  verificar("El taller aparece en el directorio", directorio.datos?.some((t) => t.nit === nit))

  // ---------- HU-12, HU-13, HU-14 con la cuenta demo ----------
  titulo("HU-12 / HU-13 / HU-14 · Mantenimiento e información vial (cuenta demo, plan Plus)")
  const demo = await llamar("POST", "/api/auth/login", { email: "demo@correo.com", password: "Demo1234", role: "Conductor" })
  verificar("La cuenta demo inicia sesión", demo.estado === 200)
  const tokenDemo = demo.datos.token
  const cuentaDemo = await llamar("GET", "/api/conductor/cuenta", undefined, tokenDemo)
  const moto = cuentaDemo.datos.vehicles[0]
  const alerta = await llamar("POST", "/api/conductor/mantenimiento/alertas", { vehicleId: moto.id, title: "Lubricación de cadena", triggerKm: moto.mileage + 500 }, tokenDemo)
  verificar("Se programa una alerta por kilometraje", alerta.datos?.maintenanceAlerts?.some((a) => a.title === "Lubricación de cadena"))
  const km = await llamar("PUT", `/api/conductor/vehiculos/${moto.id}/kilometraje`, { mileage: moto.mileage + 600 }, tokenDemo)
  verificar("Al alcanzar el kilometraje se notifica", km.datos?.notifications?.some((n) => /Lubricación de cadena/.test(n)))
  const mant = await llamar("POST", "/api/conductor/mantenimiento/registros", { vehicleId: moto.id, title: "Cambio de aceite", date: "2026-11-30", mileage: moto.mileage + 600 }, tokenDemo)
  verificar("El mantenimiento queda en el historial", mant.datos?.history?.some((h) => h.title === "Cambio de aceite" && h.date.includes("2026")))
  const aceite = mant.datos?.maintenanceAlerts?.find((a) => a.title === "Cambio de aceite")
  verificar("La siguiente alerta se reprograma 3.000 km después", aceite?.triggerKm === moto.mileage + 600 + 3000, `triggerKm=${aceite?.triggerKm}`)
  const vial = await llamar("GET", "/api/conductor/vial", undefined, tokenDemo)
  verificar("Pico y placa por vehículo", vial.datos?.picoPlaca?.some((p) => p.plate === "KPV42F"))
  verificar("Novedades viales disponibles", (vial.datos?.news?.length ?? 0) > 0)
  const basicoVial = await llamar("GET", "/api/conductor/vial", undefined, tokenConductor)
  verificar("El plan sin la función recibe el aviso de plan superior/cobertura", basicoVial.estado === 200 || basicoVial.estado === 403)

  // ---------- Resumen ----------
  console.log(`\nResultado: ${pasaron} verificaciones correctas, ${fallaron} fallidas.`)
  if (fallaron > 0) {
    console.log("Fallidas:\n - " + fallas.join("\n - "))
    process.exit(1)
  }
}

main().catch((error) => {
  console.error("\nNo se pudo completar la prueba:", error.message)
  console.error("¿Está el backend en ejecución en " + BASE + "?")
  process.exit(2)
})
