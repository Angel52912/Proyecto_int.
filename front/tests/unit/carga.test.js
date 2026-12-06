// Pantalla de carga: se pinta desde index.html y se retira al pintar la primera pantalla.
import { mostrarCarga, ocultarCarga } from "../../js/ui/carga.js";

describe("pantalla de carga", () => {
  beforeEach(() => {
    document.body.innerHTML = '<main id="app"></main><div id="carga" hidden></div>';
  });

  test("se muestra y se oculta marcando la app como ocupada", () => {
    const carga = /** @type {HTMLElement} */ (document.getElementById("carga"));
    const app = /** @type {HTMLElement} */ (document.getElementById("app"));

    mostrarCarga();
    expect(carga.hidden).toBe(false);
    expect(app.getAttribute("aria-busy")).toBe("true");
    // Mientras la capa cubre la app, el contenido de detrás queda inerte (sin foco ni clics).
    expect(app.hasAttribute("inert")).toBe(true);

    ocultarCarga();
    expect(carga.hidden).toBe(true);
    expect(app.getAttribute("aria-busy")).toBe("false");
    expect(app.hasAttribute("inert")).toBe(false);
  });

  test("sin los nodos en el DOM no falla", () => {
    document.body.innerHTML = "";
    expect(() => mostrarCarga()).not.toThrow();
    expect(() => ocultarCarga()).not.toThrow();
  });
});
