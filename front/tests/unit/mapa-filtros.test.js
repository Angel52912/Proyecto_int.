// Filtros avanzados de Buscar (mapa): el embudo abre el panel y todo se aplica en vivo, sin botón de confirmar
// y sin cerrar el panel, para poder seguir ajustando. Se comprueba con la API simulada.
import { renderMapa } from "../../js/features/map/pages/mapa.js";

/** Espera a que se cumpla `condicion` (la pantalla busca en un `setTimeout` y el precio espera a que se deje de escribir). */
async function esperarHasta(condicion, ms = 2500) {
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
const puntoVisible = (pantalla) => !pantalla.querySelector(".buscador__filtros .punto-aviso").hidden;

beforeEach(() => {
  globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 0);
});

afterEach(() => {
  document.body.replaceChildren();
  delete globalThis.requestAnimationFrame;
});

test("los filtros se aplican al instante y el panel sigue abierto", async () => {
  const pantalla = await renderMapa({ consulta: new URLSearchParams() });
  document.body.append(pantalla);
  expect(await esperarHasta(() => filas() > 0)).toBe(true);

  const boton = pantalla.querySelector(".buscador__filtros");
  const panel = pantalla.querySelector("#filtros-mapa");
  boton.click();
  expect(boton.getAttribute("aria-expanded")).toBe("true");
  expect(panel.getAttribute("aria-hidden")).toBe("false");

  // Calificación 4 o más: se aplica con el cambio del selector, sin pulsar nada más.
  const calificacion = panel.querySelector('[name="min_rating"]');
  calificacion.value = "4";
  calificacion.dispatchEvent(new Event("change", { bubbles: true }));
  expect(await esperarHasta(() => filas() === 2)).toBe(true);
  expect(panel.getAttribute("aria-hidden")).toBe("false");

  // Precio 1: la lista queda vacía y el panel continúa abierto.
  const precio = panel.querySelector('[name="max_price"]');
  precio.value = "1";
  precio.dispatchEvent(new Event("input", { bubbles: true }));
  expect(await esperarHasta(vacio)).toBe(true);
  expect(panel.getAttribute("aria-hidden")).toBe("false");
  expect(puntoVisible(pantalla)).toBe(true);
});

test("«Precio máximo» acepta importes redondos (p. ej. 500) y se aplica al dejar de escribir", async () => {
  const pantalla = await renderMapa({ consulta: new URLSearchParams() });
  document.body.append(pantalla);
  expect(await esperarHasta(() => filas() > 0)).toBe(true);

  const boton = pantalla.querySelector(".buscador__filtros");
  const panel = pantalla.querySelector("#filtros-mapa");
  boton.click();
  const precio = /** @type {HTMLInputElement} */ (panel.querySelector('[name="max_price"]'));

  // Primero un precio imposible para vaciar la lista…
  precio.value = "1";
  precio.dispatchEvent(new Event("input", { bubbles: true }));
  expect(await esperarHasta(vacio)).toBe(true);

  // …y ahora 500: antes el step="10" lo invalidaba y el formulario no se enviaba.
  precio.value = "500";
  expect(precio.checkValidity()).toBe(true);
  precio.dispatchEvent(new Event("input", { bubbles: true }));

  expect(await esperarHasta(() => filas() > 1 && filasMovil() > 1)).toBe(true);
  expect(panel.getAttribute("aria-hidden")).toBe("false");
  expect(puntoVisible(pantalla)).toBe(true);
});

test("«Limpiar filtros» los quita sin cerrar el panel", async () => {
  const pantalla = await renderMapa({ consulta: new URLSearchParams() });
  document.body.append(pantalla);
  expect(await esperarHasta(() => filas() > 0)).toBe(true);

  const boton = pantalla.querySelector(".buscador__filtros");
  const panel = pantalla.querySelector("#filtros-mapa");
  boton.click();
  const precio = panel.querySelector('[name="max_price"]');
  precio.value = "1";
  precio.dispatchEvent(new Event("input", { bubbles: true }));
  expect(await esperarHasta(vacio)).toBe(true);
  expect(puntoVisible(pantalla)).toBe(true);

  const limpiar = [...panel.querySelectorAll("button")].find((b) => b.textContent.includes("Limpiar"));
  limpiar.click();

  expect(await esperarHasta(() => filas() > 0)).toBe(true);
  expect(puntoVisible(pantalla)).toBe(false);
  expect(panel.getAttribute("aria-hidden")).toBe("false");
});

test("el texto del buscador (colonia o C.P.) también se aplica mientras se escribe", async () => {
  const pantalla = await renderMapa({ consulta: new URLSearchParams() });
  document.body.append(pantalla);
  expect(await esperarHasta(() => filas() > 1)).toBe(true);

  const entrada = pantalla.querySelector('.mapa__superior input[type="search"]');
  entrada.value = "Centro";
  entrada.dispatchEvent(new Event("input", { bubbles: true }));

  // El simulado solo tiene un taller en la colonia Centro: se filtra solo, sin pulsar Enter.
  expect(await esperarHasta(() => filas() === 1)).toBe(true);
  expect(document.querySelector(".mapa__lateral .mapa__fila").textContent).toContain("Calzado El Buen Paso");
});
