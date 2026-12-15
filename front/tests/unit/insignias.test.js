// Contadores de avisos sin leer en la barra de navegación (features/requests/insignias.js).
import { jest } from "@jest/globals";

jest.unstable_mockModule("../../../apis/supabaseClient.js", () => ({ obtenerCliente: () => ({}), obtenerSesion: async () => null }));

const { contarPorPestana, pintarContadores } = await import("../../js/features/requests/insignias.js");

test("cuenta los avisos del cliente en Pedidos y Chats, e ignora los que no tienen pestaña", () => {
  const avisos = [{ type: "quote_received" }, { type: "order_created" }, { type: "order_ready" }, { type: "desconocido" }];
  expect(contarPorPestana("client", avisos)).toEqual({ chats: 1, pedidos: 2 });
});

test("cuenta los avisos del artesano en Solicitudes, Tablero y Perfil", () => {
  const avisos = [{ type: "request_received" }, { type: "quote_accepted" }, { type: "review_received" }, { type: "order_created" }];
  expect(contarPorPestana("craftsman", avisos)).toEqual({ solicitudes: 1, tablero: 1, perfil: 1 });
});

test("pinta un punto fijo y deja la cantidad para el hover, y lo quita cuando llega a cero", () => {
  document.body.innerHTML = '<nav class="nav-inferior"><a class="nav-inferior__enlace" data-pestana="pedidos">Pedidos</a><a class="nav-inferior__enlace" data-pestana="chats">Chats</a></nav>';
  pintarContadores({ pedidos: 2 });
  const pedidos = /** @type {HTMLElement} */ (document.querySelector('[data-pestana="pedidos"]'));
  // El punto no muestra la cantidad: es solo un aviso fijo.
  expect(pedidos.querySelector(".nav-inferior__punto")?.textContent).toBe("");
  expect(pedidos.querySelector(".nav-inferior__punto")?.getAttribute("aria-hidden")).toBe("true");
  // La cantidad sí está en el DOM (el CSS la despliega con hover/foco) y el lector la anuncia.
  expect(pedidos.querySelector(".nav-inferior__contador")?.textContent).toBe("2");
  expect(pedidos.querySelector(".nav-inferior__contador")?.getAttribute("aria-hidden")).toBe("true");
  expect(pedidos.querySelector(".nav-inferior__aviso-sr")?.textContent).toBe(", 2 sin leer");
  expect(document.querySelector('[data-pestana="chats"] .nav-inferior__punto')).toBeNull();
  // Repintar no duplica el punto ni la cantidad.
  pintarContadores({ pedidos: 3 });
  expect(pedidos.querySelectorAll(".nav-inferior__punto")).toHaveLength(1);
  expect(pedidos.querySelector(".nav-inferior__contador")?.textContent).toBe("3");
  pintarContadores({});
  expect(pedidos.querySelector(".nav-inferior__punto")).toBeNull();
  expect(pedidos.querySelector(".nav-inferior__contador")).toBeNull();
  expect(pedidos.querySelector(".nav-inferior__aviso-sr")).toBeNull();
});
