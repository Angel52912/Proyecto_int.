// Seguimiento del pedido: el chat sigue en la tarjeta del cliente, no en el encabezado.
import { readFileSync } from "node:fs";
import { jest } from "@jest/globals";

jest.unstable_mockModule("../../../apis/config.js", () => ({ USAR_API_SIMULADA: true }));
jest.unstable_mockModule("../../../apis/supabaseClient.js", () => ({ obtenerCliente: () => ({}), obtenerSesion: async () => null }));

const { crearRouter } = await import("../../js/router.js");
const { rutas: rutasAuth } = await import("../../js/features/auth/routes.js");
const { rutas: rutasMapa } = await import("../../js/features/map/routes.js");
const { rutas: rutasSolicitudes } = await import("../../js/features/requests/routes.js");
const { rutas: rutasChat } = await import("../../js/features/chat/routes.js");
const { rutas: rutasPresupuestos } = await import("../../js/features/quotes/routes.js");
const { rutas: rutasPedidos } = await import("../../js/features/orders/routes.js");

const sim = await import("../../../apis/api-mixanab/requests/simulacion.js");
const solicitudes = await import("../../../apis/api-mixanab/requests/api.mock.js");
const quotes = await import("../../../apis/api-mixanab/quotes/api.mock.js");
const { fechaDeHoy } = await import("../../../apis/api-mixanab/quotes/validar.js");

const cssSeguimiento = readFileSync(new URL("../../css/seguimiento.css", import.meta.url), "utf8");

const FOTO = { type: "image/jpeg", size: 2048 };
const ENTREGA = fechaDeHoy(new Date(Date.now() + 86_400_000));
const esperar = (ms = 50) => new Promise((resolver) => setTimeout(resolver, ms));
/** @returns {HTMLElement} */
const app = () => /** @type {HTMLElement} */ (document.getElementById("app"));

/** @param {string} selector @returns {HTMLElement} */
function elemento(selector) {
  const nodo = app().querySelector(selector);
  if (nodo === null) throw new Error(`No está en pantalla: ${selector}`);
  return /** @type {HTMLElement} */ (nodo);
}

/** @param {string} ruta */
async function ir(ruta) {
  window.location.hash = `#${ruta}`;
  await esperar();
}

/** @type {string} */
let solicitudId;
/** @type {string} */
let pedidoId;

beforeAll(async () => {
  sim.reiniciarSimulacion();
  document.body.innerHTML = '<main id="app"></main>';
  window.scrollTo = () => {};

  sim.fijarSesionSimulada({ sesion: true, rol: "client", activo: true });
  const borrador = await solicitudes.createRequestDraft({
    workshop_id: sim.ID_TALLER_SIMULADO,
    service_type: "repair",
    description: "La suela izquierda está despegada.",
  });
  await solicitudes.addRequestPhoto(borrador.id, FOTO);
  await solicitudes.submitRequest(borrador.id);

  sim.fijarSesionSimulada({ sesion: true, rol: "craftsman", activo: true });
  const presupuesto = await quotes.sendQuote(borrador.id, {
    amount_mxn: 450,
    delivery_date: ENTREGA,
    detail: { note: "Cambio de suela" },
  });

  sim.fijarSesionSimulada({ sesion: true, rol: "client", activo: true });
  const aceptacion = await quotes.respondQuote(presupuesto.id, true);
  solicitudId = borrador.id;
  pedidoId = /** @type {string} */ (aceptacion.order_id);

  window.location.hash = `#/pedido/${pedidoId}`;
  const rutas = [...rutasAuth, ...rutasMapa, ...rutasSolicitudes, ...rutasChat, ...rutasPresupuestos, ...rutasPedidos];
  await crearRouter({ rutas, contenedor: app(), obtenerSesion: async () => null }).iniciar();
  await esperar();
});

test("el encabezado del seguimiento del cliente conserva Volver y título, pero no el chat", () => {
  expect(elemento(".barra__volver").getAttribute("href")).toBe("#/pedidos");
  expect(elemento(".barra__titulo").textContent).toMatch(/^Pedido #/);
  expect(app().querySelector(".barra__chat")).toBeNull();
});

test("«Escribir al taller» sigue abriendo la conversación de este pedido", async () => {
  const enlace = [...app().querySelectorAll("a")].find((a) => a.textContent?.trim() === "Escribir al taller");
  expect(enlace).toBeDefined();
  expect(enlace?.getAttribute("href")).toBe(`#/chat/${solicitudId}`);
  enlace?.click();
  await esperar();
  expect(window.location.hash).toBe(`#/chat/${solicitudId}`);
  expect(elemento(".barra__titulo").textContent).toBe(sim.NOMBRE_TALLER_SIMULADO);
  expect(app().querySelector(".chat__entrada")).not.toBeNull();
});

test("la vista del artesano mantiene su chat de encabezado hacia el cliente", async () => {
  sim.fijarSesionSimulada({ sesion: true, rol: "craftsman", activo: true });
  await ir(`/artesano/pedido/${pedidoId}`);
  const chat = elemento(".barra__chat");
  expect(chat.getAttribute("href")).toBe(`#/artesano/chat/${solicitudId}`);
  expect(chat.getAttribute("aria-label")).toBe("Escribir al cliente");
});

test("en móvil la acción de escribir queda fija sobre la navegación inferior", () => {
  expect(cssSeguimiento).toMatch(/@media \(max-width: 767px\)[\s\S]*?\.seguimiento__acciones\s*\{[^}]*position:\s*sticky[^}]*bottom:\s*calc\(var\(--alto-nav\)/s);
});
