// Completado automático de avisos: al abrir la pantalla a la que apuntan, o cuando lo anunciado ya se
// atendió (solicitud contestada, presupuesto respondido, pedido recogido), el aviso se marca como leído
// y desaparece de "Nuevos". El backend solo expone `read_at`, así que "completado" = leído.
import { textoDelAviso } from "./avisos.js";
import { api } from "./index.js";
import { api as apiPedidos } from "../orders/index.js";
import { api as apiPresupuestos } from "../quotes/index.js";

/** Áreas que llevan a la misma solicitud: el chat y el formulario para enviar el presupuesto. */
const AREAS_DE_LA_SOLICITUD = new Set(["chat", "solicitud"]);

/**
 * @param {string | null | undefined} ruta
 * @returns {string[]} segmentos sin barras vacías ni query.
 */
function segmentos(ruta) {
  return String(ruta ?? "")
    .split("?")[0]
    .split("/")
    .filter(Boolean);
}

/**
 * Compara dos segmentos. En la barra del artesano, el chat y el formulario de presupuesto de una misma
 * solicitud son la misma pantalla a efectos del aviso que anuncia la nueva solicitud.
 * @param {string} a
 * @param {string} b
 * @param {string | undefined} anterior
 * @returns {boolean}
 */
function mismoSegmento(a, b, anterior) {
  if (a === b) return true;
  return anterior === "artesano" && AREAS_DE_LA_SOLICITUD.has(a) && AREAS_DE_LA_SOLICITUD.has(b);
}

/**
 * ¿La pantalla actual muestra el destino del aviso? Se aceptan sus subpantallas (`/pedido/o1` y
 * `/pedido/o1/recoger`) y el chat y el formulario de la misma solicitud (`/artesano/chat/r1` y
 * `/artesano/solicitud/r1`).
 * @param {string | null | undefined} destino
 * @param {string | null | undefined} actual
 * @returns {boolean}
 */
export function rutaCoincide(destino, actual) {
  const a = segmentos(destino);
  const b = segmentos(actual);
  if (a.length === 0 || b.length === 0) return false;
  const comun = Math.min(a.length, b.length);
  for (let indice = 0; indice < comun; indice += 1) {
    if (!mismoSegmento(a[indice], b[indice], a[indice - 1])) return false;
  }
  return true;
}

/**
 * Avisos cuyo destino es la pantalla actual.
 * @param {Array<{ type: string, payload?: Record<string, any> }>} avisos
 * @param {string} ruta
 * @returns {any[]}
 */
export function avisosDeLaRuta(avisos, ruta) {
  return avisos.filter((aviso) => {
    const { ruta: destino } = textoDelAviso(aviso);
    return destino !== null && rutaCoincide(destino, ruta);
  });
}

/**
 * ¿El aviso ya no tiene nada que hacer? Por ejemplo, una "Nueva solicitud" que el taller ya contestó
 * (el estado dejó de ser `open`), un presupuesto que el cliente ya aceptó o rechazó, o un pedido listo
 * que ya se entregó.
 * @param {{ type: string, payload?: Record<string, any> }} aviso
 * @param {{ solicitudes?: any[], ordenes?: any[], presupuestos?: any[] }} [datos]
 * @returns {boolean}
 */
export function avisoYaResuelto(aviso, datos = {}) {
  const payload = aviso.payload ?? {};
  switch (aviso.type) {
    case "request_received": {
      const solicitud = datos.solicitudes?.find((s) => s.id === payload.request_id);
      return solicitud !== undefined && solicitud.status !== "open";
    }
    case "quote_received": {
      const presupuesto = datos.presupuestos?.find((q) => q.id === payload.quote_id);
      return presupuesto !== undefined && presupuesto.status !== "sent";
    }
    case "order_created":
    case "order_ready": {
      const orden = datos.ordenes?.find((o) => o.id === payload.order_id);
      return orden !== undefined && (orden.status === "delivered" || orden.status === "cancelled");
    }
    case "order_phase_changed": {
      const orden = datos.ordenes?.find((o) => o.id === payload.order_id);
      if (orden === undefined) return false;
      if (orden.status === "delivered" || orden.status === "cancelled") return true;
      const fase = Number(payload.phase);
      return Number.isFinite(fase) && orden.phase > fase;
    }
    default:
      return false;
  }
}

/**
 * Datos que hacen falta para decidir si un aviso quedó resuelto. Solo se consulta lo que los avisos
 * presentes necesitan, para no gastar llamadas en cada pantalla.
 * @param {any[]} avisos
 * @param {{ avisos: any, pedidos: any, presupuestos: any }} deps
 * @returns {Promise<{ solicitudes: any[], ordenes: any[], presupuestos: any[] }>}
 */
async function leerEstado(avisos, deps) {
  const tipos = new Set(avisos.map((aviso) => aviso.type));
  const datos = { solicitudes: [], ordenes: [], presupuestos: [] };
  if (tipos.has("request_received")) {
    datos.solicitudes = await deps.avisos.listMyRequests().catch(() => []);
  }
  if (["order_created", "order_ready", "order_phase_changed"].some((tipo) => tipos.has(tipo))) {
    datos.ordenes = await deps.pedidos.listMyOrders().catch(() => []);
  }
  if (tipos.has("quote_received")) {
    const ids = [...new Set(avisos.filter((aviso) => aviso.type === "quote_received" && aviso.payload?.quote_id).map((aviso) => aviso.payload.quote_id))].slice(0, 10);
    const presupuestos = await Promise.all(ids.map((id) => deps.presupuestos.getQuote(id).catch(() => null)));
    datos.presupuestos = presupuestos.filter(Boolean);
  }
  return datos;
}

/** Rutas con una lectura en curso, para no duplicar el trabajo si la pantalla se repinta rápido. */
const enCurso = new Set();

/**
 * Marca como leídos los avisos que apuntan a `ruta` y los que ya se resolvieron. Devuelve sus ids.
 * Las dependencias se pueden inyectar para probar la lógica sin tocar la API real.
 * @param {string} ruta
 * @param {{ avisos?: any, pedidos?: any, presupuestos?: any }} [dependencias]
 * @returns {Promise<string[]>}
 */
export async function completarAvisosDeLaPantalla(ruta, dependencias = {}) {
  if (enCurso.has(ruta)) return [];
  enCurso.add(ruta);
  try {
    const deps = {
      avisos: dependencias.avisos ?? api,
      pedidos: dependencias.pedidos ?? apiPedidos,
      presupuestos: dependencias.presupuestos ?? apiPresupuestos,
    };
    const avisos = await deps.avisos.listMyNotifications({ unreadOnly: true }).catch(() => []);
    if (avisos.length === 0) return [];
    const datos = await leerEstado(avisos, deps);
    const completados = avisos.filter((aviso) => {
      const { ruta: destino } = textoDelAviso(aviso);
      return (destino !== null && rutaCoincide(destino, ruta)) || avisoYaResuelto(aviso, datos);
    });
    if (completados.length === 0) return [];
    await Promise.all(completados.map((aviso) => deps.avisos.markNotificationRead(aviso.id).catch(() => null)));
    // Los contadores y la campana se actualizan sin esperar a la siguiente pantalla.
    window.dispatchEvent(new CustomEvent("mixanab:avisos-completados"));
    return completados.map((aviso) => aviso.id);
  } finally {
    enCurso.delete(ruta);
  }
}

/** Se instala una vez: completa avisos cada vez que el router termina de pintar una pantalla. */
export function instalarCompletadoAutomatico() {
  window.addEventListener("mixanab:pantalla", (evento) => {
    const ruta = /** @type {CustomEvent} */ (evento).detail?.ruta;
    if (typeof ruta === "string" && ruta !== "") void completarAvisosDeLaPantalla(ruta);
  });
}
