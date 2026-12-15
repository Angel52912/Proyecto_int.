// Avisos (notificaciones) de cliente y artesano: texto y destino de cada tipo, y la campana con contador en vivo.
import { NOMBRE_FASE } from "../orders/fases.js";
import { alSalir } from "../../ui/ciclo.js";
import { crear, enlace } from "../../ui/dom.js";
import { icono } from "../../ui/iconos.js";
import { api } from "./index.js";

/** @typedef {"client" | "craftsman"} RolAvisos */
/** @typedef {{ titulo: string, detalle: string, ruta: string | null, icono: string }} TextoAviso */

/** Pantalla de avisos de cada rol. */
export const RUTA_AVISOS = Object.freeze({ client: "/avisos", craftsman: "/artesano/avisos" });

/**
 * Texto y destino de un aviso según su `type` y `payload` (docs/contrato-api.md). Los tipos desconocidos se muestran
 * con un texto genérico y sin destino.
 * @param {{ type: string, payload: Record<string, any> }} aviso
 * @returns {TextoAviso}
 */
export function textoDelAviso({ type, payload }) {
  const p = payload ?? {};
  switch (type) {
    case "request_received":
      return { titulo: "Nueva solicitud", detalle: "Toca para revisar la solicitud y enviar un presupuesto.", ruta: p.request_id ? `/artesano/chat/${p.request_id}` : null, icono: "solicitudes" };
    case "request_cancelled":
      return { titulo: "Solicitud cancelada", detalle: "Toca para ver el chat de la solicitud cancelada.", ruta: p.request_id ? `/artesano/chat/${p.request_id}` : null, icono: "cerrar" };
    case "quote_received":
      return { titulo: "Te enviaron un presupuesto", detalle: "Toca para revisar el presupuesto y decidir si lo aceptas.", ruta: p.quote_id ? `/presupuesto/${p.quote_id}` : null, icono: "dinero" };
    case "quote_accepted":
      return { titulo: "Presupuesto aceptado", detalle: "Toca para ver el pedido y empezar el trabajo.", ruta: p.order_id ? `/artesano/pedido/${p.order_id}` : null, icono: "check" };
    case "quote_rejected":
      return { titulo: "Presupuesto rechazado", detalle: "Toca para enviar un nuevo presupuesto desde el chat.", ruta: p.request_id ? `/artesano/chat/${p.request_id}` : null, icono: "dinero" };
    case "order_created":
      return { titulo: "Pedido confirmado", detalle: "Toca para ver el pedido y el taller empezará a trabajar en tu calzado.", ruta: p.order_id ? `/pedido/${p.order_id}` : null, icono: "pedidos" };
    case "order_phase_changed": {
      const fase = NOMBRE_FASE[/** @type {number} */ (p.phase)];
      const detalle = fase ? `Toca para ver la fase: ${p.corrected ? "Se corrigió la fase: ahora" : "Ahora"} está en ${fase}.` : "Toca para ver el avance en tu pedido.";
      return { titulo: "Tu pedido avanzó", detalle, ruta: p.order_id ? `/pedido/${p.order_id}` : null, icono: "reparacion" };
    }
    case "order_ready":
      return { titulo: "¡Tu pedido está listo!", detalle: "Toca para ver tu PIN o QR y recogerlo.", ruta: p.order_id ? `/pedido/${p.order_id}/recoger` : null, icono: "qr" };
    case "order_delivered":
      return { titulo: "Pedido entregado", detalle: "Toca para calificar al taller.", ruta: p.order_id ? `/pedido/${p.order_id}/calificar` : null, icono: "estrella" };
    case "review_received": {
      const estrellas = Number(p.rating);
      const calificacion = Number.isInteger(estrellas) ? `Te calificaron con ${estrellas} ${estrellas === 1 ? "estrella" : "estrellas"}.` : "Un cliente calificó tu trabajo.";
      return { titulo: "Nueva calificación", detalle: `Toca para ver tu calificación en el perfil. ${calificacion}`, ruta: "/artesano/perfil", icono: "estrella" };
    }
    case "workshop_suspended":
      return { titulo: "Tu taller fue suspendido", detalle: "Toca para revisar tu taller: no aparece en búsquedas. Escríbenos si crees que es un error.", ruta: "/artesano/taller", icono: "escudo" };
    case "workshop_reactivated":
      return { titulo: "Tu taller está activo de nuevo", detalle: "Toca para confirmar que tu taller vuelve a aparecer en búsquedas.", ruta: "/artesano/taller", icono: "escudo" };
    default:
      return { titulo: "Aviso", detalle: "Tienes una novedad.", ruta: null, icono: "campana" };
  }
}

/** @typedef {"cuero" | "cenote" | "miel" | "exito" | "error"} TonoAviso */

/** Color del ícono de cada tipo de aviso: buenas noticias en verde, dinero en cenote, problemas en rojo. */
const TONO_AVISO = /** @type {Readonly<Record<string, TonoAviso>>} */ (
  Object.freeze({
    request_received: "miel",
    request_cancelled: "error",
    quote_received: "cenote",
    quote_accepted: "exito",
    quote_rejected: "error",
    order_created: "cenote",
    order_phase_changed: "cuero",
    order_ready: "exito",
    order_delivered: "miel",
    review_received: "miel",
    workshop_suspended: "error",
    workshop_reactivated: "exito",
  })
);

/**
 * @param {string} tipo
 * @returns {TonoAviso}
 */
export function tonoDelAviso(tipo) {
  return TONO_AVISO[tipo] ?? "cuero";
}

/**
 * Texto del contador de la campana ("9+" a partir de 10). Vacío si no hay avisos sin leer.
 * @param {number} sinLeer
 * @returns {string}
 */
export function textoContador(sinLeer) {
  if (!Number.isFinite(sinLeer) || sinLeer <= 0) return "";
  return sinLeer > 9 ? "9+" : String(sinLeer);
}

/**
 * Campana que abre la pantalla de avisos, con el número de avisos sin leer al día (Realtime).
 * La suscripción se cancela al salir de la pantalla.
 * @param {RolAvisos} rol
 * @returns {HTMLAnchorElement}
 */
export function crearCampana(rol) {
  const contador = crear("span", { clase: "contador-avisos", attrs: { "aria-hidden": "true", hidden: true } });
  const campana = enlace(RUTA_AVISOS[rol], { clase: "boton-circular", attrs: { "aria-label": "Avisos" } }, [icono("campana"), contador]);
  let sinLeer = 0;
  const pintar = () => {
    const texto = textoContador(sinLeer);
    contador.textContent = texto;
    contador.hidden = texto === "";
    campana.setAttribute("aria-label", texto === "" ? "Avisos" : `Avisos, ${sinLeer} sin leer`);
  };

  let salio = false;
  /** @type {(() => void) | null} */
  let cancelar = null;
  /** Al completarse avisos en otra pantalla, la campana vuelve a contar en vez de quedarse con el número viejo. */
  const alCompletar = () => {
    api
      .countUnreadNotifications()
      .then((n) => {
        sinLeer = n;
        pintar();
      })
      .catch(() => {});
  };
  window.addEventListener("mixanab:avisos-completados", alCompletar);
  alSalir(() => {
    salio = true;
    cancelar?.();
    window.removeEventListener("mixanab:avisos-completados", alCompletar);
  });
  api
    .countUnreadNotifications()
    .then((n) => {
      sinLeer = n;
      pintar();
    })
    .catch(() => {});
  api
    .subscribeToNotifications(() => {
      sinLeer += 1;
      pintar();
    })
    .then((c) => {
      if (salio) c();
      else cancelar = c;
    })
    .catch(() => {});
  return campana;
}
