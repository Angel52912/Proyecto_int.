// CU-07: «Usar como perfil» promueve una foto de trabajo sin subir ni borrar archivos.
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
const FOTO = { type: "image/jpeg", size: 1000 };

test("«Usar como perfil» mueve la insignia Perfil a la foto elegida", async () => {
  tallerMock.reiniciarSimulacion();
  await tallerMock.saveMyWorkshop({ name: "Taller Prueba", lat: 20.9, lng: -89.6 });
  const anterior = await tallerMock.addWorkshopPhoto(FOTO, "profile");
  const elegida = await tallerMock.addWorkshopPhoto(FOTO, "work");

  const pantalla = await renderTaller();
  await esperar();

  const miniaturas = () => [...pantalla.querySelectorAll(".taller__fotos .solicitar__foto")];
  const deTrabajo = miniaturas().find((n) => n.querySelector('img[alt="Foto de trabajo"]'));
  const srcElegida = deTrabajo?.querySelector("img")?.getAttribute("src");
  const boton = [...(deTrabajo?.querySelectorAll("button") ?? [])].find((b) => b.textContent?.trim() === "Usar como perfil");
  expect(boton).toBeDefined();

  /** @type {HTMLButtonElement} */ (boton).click();
  await esperar(40);

  const promovida = miniaturas().find((n) => n.querySelector("img")?.getAttribute("src") === srcElegida);
  expect(promovida?.querySelector(".insignia")?.textContent).toBe("Perfil");
  expect(promovida?.querySelector("img")?.getAttribute("alt")).toBe("Foto de perfil del taller");
  expect(promovida?.textContent).not.toContain("Usar como perfil");
  expect(miniaturas().filter((n) => n.querySelector(".insignia")?.textContent === "Perfil")).toHaveLength(1);
  expect(pantalla.textContent).toContain("Foto de perfil actualizada.");

  const fotos = (await tallerMock.getMyWorkshop())?.photos ?? [];
  expect(fotos.filter((f) => f.kind === "profile").map((f) => f.id)).toEqual([elegida.id]);
  expect(fotos.find((f) => f.id === anterior.id)?.kind).toBe("work");
  expect(fotos.find((f) => f.id === elegida.id)).toMatchObject({ id: elegida.id, path: elegida.path, sort: elegida.sort, kind: "profile" });
});
