import { aplicarTema, CLAVE_TEMA, crearSelectorTema, obtenerTema } from "../../js/ui/tema.js";

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.tema;
  document.body.innerHTML = "";
});

describe("tema de color", () => {
  test("por omisión sigue al sistema (sin data-tema ni preferencia guardada)", () => {
    expect(obtenerTema()).toBe("auto");
    expect(document.documentElement.dataset.tema).toBeUndefined();
  });

  test("aplicarTema marca <html data-tema> y lo guarda; Automático lo quita", () => {
    aplicarTema("oscuro");
    expect(document.documentElement.dataset.tema).toBe("oscuro");
    expect(localStorage.getItem(CLAVE_TEMA)).toBe("oscuro");
    expect(obtenerTema()).toBe("oscuro");
    aplicarTema("auto");
    expect(document.documentElement.dataset.tema).toBeUndefined();
    expect(localStorage.getItem(CLAVE_TEMA)).toBeNull();
  });

  test("un valor guardado desconocido cuenta como Automático", () => {
    localStorage.setItem(CLAVE_TEMA, "morado");
    expect(obtenerTema()).toBe("auto");
  });

  test("el selector marca la opción actual y cambia el tema al tocar otra", () => {
    aplicarTema("claro");
    const selector = crearSelectorTema();
    document.body.append(selector);
    const grupo = selector.querySelector('[role="radiogroup"]');
    expect(grupo?.getAttribute("aria-labelledby")).toBe("selector-tema-titulo");
    const opciones = [...selector.querySelectorAll('[role="radio"]')];
    expect(opciones.map((b) => b.textContent)).toEqual(["Automático", "Claro", "Oscuro"]);
    expect(opciones.map((b) => b.getAttribute("aria-checked"))).toEqual(["false", "true", "false"]);
    opciones[2].click();
    expect(document.documentElement.dataset.tema).toBe("oscuro");
    expect(opciones.map((b) => b.getAttribute("aria-checked"))).toEqual(["false", "false", "true"]);
    // Solo la opción elegida entra en el orden de tabulación.
    expect(opciones.map((b) => b.getAttribute("tabindex"))).toEqual(["-1", "-1", "0"]);
  });

  test("las flechas cambian de opción y envuelven el grupo", () => {
    aplicarTema("auto");
    const selector = crearSelectorTema();
    document.body.append(selector);
    const [auto, claro, oscuro] = /** @type {HTMLButtonElement[]} */ ([...selector.querySelectorAll('[role="radio"]')]);

    auto.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(document.documentElement.dataset.tema).toBe("claro");
    expect(claro.getAttribute("aria-checked")).toBe("true");
    expect(claro.getAttribute("tabindex")).toBe("0");
    expect(auto.getAttribute("tabindex")).toBe("-1");
    expect(document.activeElement).toBe(claro);

    auto.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    expect(document.documentElement.dataset.tema).toBe("oscuro");
    expect(oscuro.getAttribute("aria-checked")).toBe("true");
    expect(document.activeElement).toBe(oscuro);
  });
});
