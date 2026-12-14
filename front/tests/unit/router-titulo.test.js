// Título de la pestaña por vista. Va en su propio archivo porque cada router de prueba deja su
// listener de `hashchange`; aquí solo hay uno y no compite con otros.
import { crearRouter } from "../../js/router.js";

describe("título de la pestaña", () => {
  test("sigue a la pantalla principal y al detalle", async () => {
    document.body.innerHTML = '<main id="app"></main>';
    document.title = "MiXanab";
    window.location.hash = "";

    const contenedor = /** @type {HTMLElement} */ (document.getElementById("app"));
    /** @param {string} clase @param {string} texto */
    const vista = (clase, texto) => () => {
      const div = document.createElement("div");
      const h1 = document.createElement("h1");
      h1.className = clase;
      h1.textContent = texto;
      div.append(h1);
      return div;
    };
    const rutas = [
      { path: "/principal", render: vista("barra__titulo", "¿Qué restauramos hoy?") },
      { path: "/mapa", render: vista("oculto-visual", "Mapa de talleres") },
      { path: "/pedidos", render: vista("barra__titulo", "Mis pedidos") },
      { path: "/chats", render: vista("barra__titulo", "Chats") },
      { path: "/perfil", render: vista("pantalla__titulo", "Mi perfil") },
      { path: "/pedido/:orderId", render: vista("barra__titulo", "Pedido MX-1") },
    ];

    window.location.hash = "#/principal";
    const router = crearRouter({ rutas, contenedor, obtenerSesion: async () => null });
    await router.iniciar();
    expect(document.title).toBe("Inicio · MiXanab");

    window.location.hash = "#/mapa";
    await new Promise((r) => setTimeout(r, 20));
    expect(document.title).toBe("Buscar · MiXanab");

    window.location.hash = "#/pedidos";
    await new Promise((r) => setTimeout(r, 20));
    expect(document.title).toBe("Pedidos · MiXanab");

    window.location.hash = "#/chats";
    await new Promise((r) => setTimeout(r, 20));
    expect(document.title).toBe("Chats · MiXanab");

    window.location.hash = "#/perfil";
    await new Promise((r) => setTimeout(r, 20));
    expect(document.title).toBe("Mi perfil · MiXanab");

    // Pantallas de detalle: usan el título visible de la barra.
    window.location.hash = "#/pedido/1";
    await new Promise((r) => setTimeout(r, 20));
    expect(document.title).toBe("Pedido MX-1 · MiXanab");
  });
});
