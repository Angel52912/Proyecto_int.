// Notificaciones a la vista: un punto fijo en la pestaña que corresponde (Pedidos, Chats, Solicitudes…)
// que al pasar el mouse o enfocar muestra la cantidad, más un aviso flotante al llegar una novedad.
// Los avisos ya atendidos se completan solos (features/requests/auto-completar.js).
import { obtenerPerfilActual } from "../auth/guardia.js";
import { mostrarAvisoFlotante } from "../../ui/aviso-flotante.js";
import { crear } from "../../ui/dom.js";
import { textoContador, textoDelAviso } from "./avisos.js";
import { api } from "./index.js";

/** Pestaña de la barra donde cuenta cada tipo de aviso, por rol (ids de NAVEGACION en ui/layout.js). */
export const PESTANA_DEL_AVISO = Object.freeze({
  client: Object.freeze({
    quote_received: "chats",
    order_created: "pedidos",
    order_phase_changed: "pedidos",
    order_ready: "pedidos",
    order_delivered: "pedidos",
  }),
  craftsman: Object.freeze({
    request_received: "solicitudes",
    request_cancelled: "solicitudes",
    quote_rejected: "solicitudes",
    quote_accepted: "tablero",
    review_received: "perfil",
    workshop_suspended: "perfil",
    workshop_reactivated: "perfil",
  }),
});

/**
 * Cuántos avisos sin leer hay en cada pestaña.
 * @param {"client" | "craftsman"} rol
 * @param {{ type: string }[]} avisos
 * @returns {Record<string, number>}
 */
export function contarPorPestana(rol, avisos) {
  const mapa = /** @type {Record<string, string>} */ (PESTANA_DEL_AVISO[rol]);
  /** @type {Record<string, number>} */
  const conteo = {};
  for (const aviso of avisos) {
    const pestana = mapa[aviso.type];
    if (pestana) conteo[pestana] = (conteo[pestana] ?? 0) + 1;
  }
  return conteo;
}

/**
 * Pone (o quita) el aviso de cada pestaña de la barra y del avatar del perfil que estén en pantalla.
 * Se muestra un punto fijo (sin cantidad) y la cantidad queda en el DOM para que el CSS la despliegue
 * al pasar el mouse o al enfocar con el teclado. Así el número no estorba a cada rato.
 * @param {Record<string, number>} conteo
 */
export function pintarContadores(conteo) {
  document.querySelectorAll(".nav-inferior__enlace[data-pestana], .barra__perfil[data-pestana], .nav-inferior__perfil[data-pestana]").forEach((enlace) => {
    const cantidad = conteo[/** @type {HTMLElement} */ (enlace).dataset.pestana ?? ""] ?? 0;
    enlace.querySelectorAll(".nav-inferior__punto, .nav-inferior__contador, .nav-inferior__aviso-sr").forEach((nodo) => nodo.remove());
    if (cantidad === 0) return;
    // El punto no lleva número; el contador existe pero el CSS lo mantiene oculto hasta el hover/foco.
    const punto = crear("span", { clase: "nav-inferior__punto", attrs: { "aria-hidden": "true" } });
    const contador = crear("span", { clase: "nav-inferior__contador", texto: textoContador(cantidad), attrs: { "aria-hidden": "true" } });
    // Para lectores de pantalla: "Pedidos, 2 sin leer".
    const paraLector = crear("span", { clase: "oculto-visual nav-inferior__aviso-sr", texto: `, ${cantidad} sin leer` });
    enlace.append(punto, contador, paraLector);
  });
}

/** @type {string | null} rol con el que se está escuchando */
let rolEscuchado = null;
/** @type {(() => void) | null} */
let dejarDeEscuchar = null;
/** @type {Promise<void> | null} */
let enCurso = null;

/** Lee los avisos sin leer y actualiza los contadores; (re)abre la escucha en vivo si cambió el rol. */
async function actualizar() {
  const perfil = await obtenerPerfilActual().catch(() => null);
  const rol = perfil?.role === "client" || perfil?.role === "craftsman" ? perfil.role : null;
  if (rol !== rolEscuchado) {
    dejarDeEscuchar?.();
    dejarDeEscuchar = null;
    rolEscuchado = rol;
    if (rol) {
      dejarDeEscuchar = await api
        .subscribeToNotifications((/** @type {any} */ aviso) => {
          const texto = textoDelAviso(aviso);
          mostrarAvisoFlotante(texto.titulo, { tono: "info", detalle: texto.detalle, ruta: texto.ruta, duracion: 6000 });
          void refrescar();
        })
        .catch(() => null);
    }
  }
  if (!rol) {
    pintarContadores({});
    return;
  }
  const avisos = await api.listMyNotifications({ unreadOnly: true }).catch(() => []);
  pintarContadores(contarPorPestana(rol, avisos));
}

/** Evita lecturas encimadas cuando se cambia rápido de pantalla. */
function refrescar() {
  enCurso ??= actualizar().finally(() => {
    enCurso = null;
  });
  return enCurso;
}

/** Se instala una vez: actualiza los puntos cada vez que el router pinta una pantalla o se completa un aviso. */
export function instalarInsignias() {
  window.addEventListener("mixanab:pantalla", () => void refrescar());
  window.addEventListener("mixanab:avisos-completados", () => void refrescar());
}
