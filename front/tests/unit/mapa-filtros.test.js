// Filtros avanzados de Buscar (mapa): el embudo abre el panel, los filtros se aplican a la búsqueda y
// «Limpiar» los quita. Se comprueba con la API simulada: un precio máximo imposible deja la lista vacía.
import { renderMapa } from "../../js/features/map/pages/mapa.js";

/** Espera a que se cumpla `condicion` (la pantalla busca en un `setTimeout`). */
async function esperarHasta(condicion, ms = 2000) {
  const inicio = Date.now();
  while (Date.now() - inicio < ms) {
    if (condicion()) return true;
    await new Promise((resolver) => setTimeout(resolver, 10));
  }
  return false;
}

const listaEscritorio = () => document.querySelector(".mapa__lateral .mapa__lista");
const filas = () => document.querySelectorAll(".mapa__lateral .mapa__fila").length;
const filasMovil = () => document.querySelectorAll("#mapa-lista-movil .mapa__fila").length;
const vacio = () => (listaEscritorio()?.textContent ?? "").includes("Sin talleres con esos filtros");

beforeEach(() => {
  globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 0);
});

afterEach(() => {
  document.body.replaceChildren();
  delete globalThis.requestAnimationFrame;
});

test("el embudo abre los filtros avanzados y los aplica a la búsqueda", async () => {
  const pantalla = await renderMapa({ consulta: new URLSearchParams() });
  document.body.append(pantalla);
  expect(await esperarHasta(() => filas() > 0)).toBe(true);

  const boton = pantalla.querySelector(".buscador__filtros");
  const panel = pantalla.querySelector("#filtros-mapa");
  expect(boton.getAttribute("aria-expanded")).toBe("false");
  expect(panel.getAttribute("aria-hidden")).toBe("true");
  expect(pantalla.classList.contains("mapa--filtros-abiertos")).toBe(false);

  boton.click();
  expect(pantalla.classList.contains("mapa--filtros-abiertos")).toBe(true);
  expect(boton.getAttribute("aria-expanded")).toBe("true");
  expect(panel.getAttribute("aria-hidden")).toBe("false");

  panel.querySelector('[name="min_rating"]').value = "4";
  panel.querySelector('[name="max_price"]').value = "1";
  panel.querySelector('[name="max_distance_km"]').value = "5";
  panel.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));

  // El precio de 1 no deja resultados: el filtro llegó al servidor y el panel se cerró.
  expect(await esperarHasta(vacio)).toBe(true);
  expect(panel.getAttribute("aria-hidden")).toBe("true");
  expect(pantalla.querySelector(".buscador__filtros .punto-aviso").hidden).toBe(false);
});

test("«Precio máximo» acepta importes redondos (p. ej. 500) y aplica el filtro", async () => {
  const pantalla = await renderMapa({ consulta: new URLSearchParams() });
  document.body.append(pantalla);
  expect(await esperarHasta(() => filas() > 0)).toBe(true);

  const boton = pantalla.querySelector(".buscador__filtros");
  const panel = pantalla.querySelector("#filtros-mapa");
  boton.click();

  // Antes el input usaba step="10" con min="1", así que 500 era inválido y el formulario no se enviaba.
  const precio = /** @type {HTMLInputElement} */ (panel.querySelector('[name="max_price"]'));
  precio.value = "500";
  expect(precio.checkValidity()).toBe(true);

  panel.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));

  // El filtro sí corre: el panel se cierra, el punto aparece y las dos listas (PC y lámina móvil)
  // conservan varios talleres (los precios del simulado no superan 500), no solo uno.
  expect(await esperarHasta(() => panel.getAttribute("aria-hidden") === "true")).toBe(true);
  expect(pantalla.querySelector(".buscador__filtros .punto-aviso").hidden).toBe(false);
  expect(await esperarHasta(() => filas() > 1 && filasMovil() > 1)).toBe(true);
});

test("«Limpiar» borra los filtros avanzados y el punto del embudo", async () => {
  const pantalla = await renderMapa({ consulta: new URLSearchParams() });
  document.body.append(pantalla);
  expect(await esperarHasta(() => filas() > 0)).toBe(true);

  const boton = pantalla.querySelector(".buscador__filtros");
  const panel = pantalla.querySelector("#filtros-mapa");
  boton.click();
  panel.querySelector('[name="max_price"]').value = "1";
  panel.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  expect(await esperarHasta(vacio)).toBe(true);
  expect(pantalla.querySelector(".buscador__filtros .punto-aviso").hidden).toBe(false);

  boton.click();
  const limpiar = [...panel.querySelectorAll("button")].find((b) => b.textContent.trim() === "Limpiar");
  limpiar.click();

  expect(await esperarHasta(() => filas() > 0)).toBe(true);
  expect(pantalla.querySelector(".buscador__filtros .punto-aviso").hidden).toBe(true);
});
