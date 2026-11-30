// CU-07: «Guardar cambios» guarda y publica, «Cancelar» no guarda y el mapa se puede ampliar.
import { jest } from "@jest/globals";

jest.unstable_mockModule("../../../apis/config.js", () => ({ USAR_API_SIMULADA: true }));
jest.unstable_mockModule("../../../apis/supabaseClient.js", () => ({ obtenerCliente: () => ({}), obtenerSesion: async () => null }));
jest.unstable_mockModule("../../js/features/map/componentes.js", () => ({
  CENTRO_MERIDA: { lat: 20.967, lng: -89.623 },
  NOMBRE_SERVICIO: { repair: "Reparación", cleaning: "Limpieza" },
  crearMapaLeaflet: jest.fn(() => ({ on: jest.fn(), invalidateSize: jest.fn(), setView: jest.fn(), getZoom: jest.fn(() => 13), remove: jest.fn() })),
  ponerPin: jest.fn(() => ({ setLatLng: jest.fn(), on: jest.fn(), remove: jest.fn() })),
  quitarMapa: jest.fn(),
}));
jest.unstable_mockModule("../../js/lib/geocodificar.js", () => ({
  geocodificarDireccion: jest.fn(async () => null),
  reverseGeocodeDetallado: jest.fn(async () => null),
}));

const { renderTaller } = await import("../../js/features/workshop/pages/taller.js");
const tallerMock = await import("../../../apis/api-mixanab/workshop/api.mock.js");

const esperar = (ms = 20) => new Promise((resolver) => setTimeout(resolver, ms));

async function pantallaConTaller() {
  tallerMock.reiniciarSimulacion();
  await tallerMock.saveMyWorkshop({
    name: "Taller Prueba",
    address: "Calle 60",
    colonia: "Centro",
    lat: 20.9,
    lng: -89.6,
    services: ["repair"],
    hours: { mon: [{ open: "09:00", close: "18:00" }] },
    price_from: 100,
  });
  const pantalla = await renderTaller();
  await esperar();
  return pantalla;
}

/** @param {HTMLElement} pantalla @param {string} texto */
function botonPorTexto(pantalla, texto) {
  return [...pantalla.querySelectorAll("button")].find((boton) => boton.textContent?.trim() === texto);
}

test("el editor solo ofrece «Guardar cambios» y «Cancelar»", async () => {
  const pantalla = await pantallaConTaller();
  const textos = [...pantalla.querySelectorAll(".acciones button")].map((boton) => boton.textContent?.trim());

  expect(textos).toEqual(["Guardar cambios", "Cancelar"]);
  expect(pantalla.textContent).not.toContain("Publicar taller");
  expect(pantalla.textContent).not.toContain("Guardar y seguir publicado");
});

test("«Guardar cambios» guarda, publica el taller y vuelve a Mi taller", async () => {
  const pantalla = await pantallaConTaller();
  location.hash = "#/artesano/taller";
  /** @type {HTMLButtonElement} */ (botonPorTexto(pantalla, "Guardar cambios")).click();
  await esperar(40);

  expect(location.hash).toBe("#/artesano/perfil");

  const taller = await tallerMock.getMyWorkshop();
  expect(taller?.published).toBe(true);
});

test("«Cancelar» vuelve a Mi taller sin publicar los cambios", async () => {
  const pantalla = await pantallaConTaller();
  location.hash = "#/artesano/taller";
  /** @type {HTMLButtonElement} */ (botonPorTexto(pantalla, "Cancelar")).click();
  await esperar();

  expect(location.hash).toBe("#/artesano/perfil");
  expect((await tallerMock.getMyWorkshop())?.published).toBe(false);
});

test("el mapa se amplía a pantalla completa y se puede cerrar", async () => {
  const pantalla = await pantallaConTaller();
  const contenedor = pantalla.querySelector(".taller__mapa-contenedor");
  const boton = /** @type {HTMLButtonElement} */ (botonPorTexto(pantalla, "Ampliar mapa"));

  expect(boton).not.toBeUndefined();
  boton.click();
  const overlay = document.body.querySelector(".taller__mapa-overlay");
  expect(contenedor?.classList.contains("taller__mapa-contenedor--expandido")).toBe(true);
  expect(overlay?.contains(/** @type {Node} */ (contenedor))).toBe(true);
  expect(document.body.classList.contains("taller__mapa-abierto")).toBe(true);
  expect(boton.getAttribute("aria-pressed")).toBe("true");
  expect(boton.textContent?.trim()).toBe("Cerrar mapa");

  boton.click();
  expect(document.body.querySelector(".taller__mapa-overlay")).toBeNull();
  expect(pantalla.querySelector('.campo[data-campo="ubicacion"]')?.contains(/** @type {Node} */ (contenedor))).toBe(true);
  expect(contenedor?.classList.contains("taller__mapa-contenedor--expandido")).toBe(false);
  expect(document.body.classList.contains("taller__mapa-abierto")).toBe(false);
  expect(boton.getAttribute("aria-pressed")).toBe("false");
});

test("los íconos están dentro de .field-icon junto al control, no en otra línea", async () => {
  const pantalla = await pantallaConTaller();

  for (const id of ["nombre-taller", "direccion", "colonia", "cp", "precio"]) {
    const control = pantalla.querySelector(`#${id}`);
    const envoltorio = control?.parentElement;
    expect(envoltorio?.classList.contains("field-icon")).toBe(true);
    expect(envoltorio?.querySelector("svg.icono")).not.toBeNull();
    expect(envoltorio?.querySelector("input, select, textarea")).toBe(control);
  }

  // Los campos sin ícono no deben arrastrar el padding-left extra.
  expect(pantalla.querySelector("#descripcion-taller")?.parentElement.classList.contains("field-icon")).toBe(false);
});

test("la cabecera de cada día mantiene el interruptor y el estado dentro del contenedor", async () => {
  const pantalla = await pantallaConTaller();
  const cabeceras = pantalla.querySelectorAll(".horario__dia .horario__cabecera");

  expect(cabeceras).toHaveLength(7);
  for (const cabecera of cabeceras) {
    const control = cabecera.querySelector(".horario__control");
    expect(control?.querySelector(".interruptor")).not.toBeNull();
    expect(control?.querySelector(".horario__estado")?.textContent).toMatch(/Abierto|Cerrado/);
    expect(cabecera.querySelector(":scope > .interruptor")).toBeNull();
  }
  expect(pantalla.querySelector(".horario__dia")?.querySelectorAll(".horario__selector")).toHaveLength(2);
});
