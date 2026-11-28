// Mi taller: el botón circular de Volver usa el mismo componente que Mi perfil y vuelve al tablero.
import { readFileSync } from "node:fs";
import { jest } from "@jest/globals";

jest.unstable_mockModule("../../../apis/config.js", () => ({ USAR_API_SIMULADA: true }));
jest.unstable_mockModule("../../../apis/supabaseClient.js", () => ({ obtenerCliente: () => ({}), obtenerSesion: async () => null }));

const { crearBotonVolver } = await import("../../js/ui/layout.js");
const { renderPerfilCliente } = await import("../../js/features/auth/pages/perfil-cliente.js");
const { renderMiTaller } = await import("../../js/features/workshop/pages/mi-taller.js");
const authMock = await import("../../../apis/api-inicio-sesion/api.mock.js");
const tallerMock = await import("../../../apis/api-mixanab/workshop/api.mock.js");

const cssMiTaller = readFileSync(new URL("../../css/mi-taller.css", import.meta.url), "utf8");
const cssLayout = readFileSync(new URL("../../css/layout.css", import.meta.url), "utf8");
const esperar = () => new Promise((resolver) => setTimeout(resolver, 0));

test("Volver hereda el círculo de 40×40 y comparte componente con las demás pantallas", () => {
  expect(cssLayout).toMatch(/\.barra__volver\s*\{[^}]*width:\s*40px[^}]*height:\s*40px/s);

  const boton = crearBotonVolver("/artesano/tablero", "mi-taller__volver");
  expect(boton.tagName).toBe("A");
  expect(boton.className).toBe("barra__volver mi-taller__volver");
  expect(boton.getAttribute("href")).toBe("#/artesano/tablero");
  expect(boton.getAttribute("aria-label")).toBe("Volver");
  expect(boton.getAttribute("title")).toBe("Volver");
  const icono = boton.querySelector("svg");
  expect(icono).not.toBeNull();
  expect(icono?.getAttribute("width")).toBe("22");
  expect(icono?.getAttribute("height")).toBe("22");

  // Sin clase de contexto, el componente es exactamente el que usa crearPantalla.
  expect(crearBotonVolver().className).toBe("barra__volver");
  expect(crearBotonVolver().getAttribute("href")).toBe("#/principal");
});

test("Mi taller pone botón y título en una fila, oculto en escritorio y tocable en móvil", async () => {
  expect(cssMiTaller).toMatch(/\.mi-taller__titulo-fila\s*\{[^}]*display:\s*flex[^}]*align-items:\s*center[^}]*gap:\s*12px/s);
  expect(cssMiTaller).toMatch(/\.mi-taller__volver\s*\{[^}]*display:\s*none/s);
  expect(cssMiTaller).toMatch(/@media \(max-width: 768px\)[\s\S]*?\.mi-taller__volver[\s\S]*?z-index:\s*11[\s\S]*?display:\s*inline-flex/);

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

  const pantalla = await renderMiTaller();
  await esperar();

  const titulo = pantalla.querySelector("h1.pantalla__titulo");
  const volver = pantalla.querySelector(".mi-taller__volver");
  expect(titulo?.textContent).toBe("Mi taller");
  expect(volver).not.toBeNull();
  expect(volver?.classList.contains("barra__volver")).toBe(true);
  expect(volver?.getAttribute("href")).toBe("#/artesano/tablero");
  expect(volver?.getAttribute("aria-label")).toBe("Volver");
  expect(volver?.querySelector("svg")).not.toBeNull();
  // Misma fila: botón y título comparten contenedor, sin barra superior en esta pantalla.
  expect(volver?.parentElement).toBe(titulo?.parentElement);
  expect(volver?.parentElement?.classList.contains("mi-taller__titulo-fila")).toBe(true);
  expect(pantalla.querySelector(".barra")).toBeNull();
});

test("el color del Volver sigue el tema: claro con superficie del tema y oscuro semitransparente claro", async () => {
  const claras = cssMiTaller.match(/\.mi-taller__volver\s*\{([^}]*)\}/)?.[1] ?? "";
  expect(claras).toContain("var(--color-borde)");
  expect(claras).toContain("var(--color-superficie)");
  expect(claras).toContain("var(--color-espresso)");

  const oscuras = [...cssMiTaller.matchAll(/\.mi-taller__volver\s*\{([^}]*color-mix[^}]*)\}/g)].map((coincidencia) => coincidencia[1]);
  expect(oscuras.length).toBeGreaterThanOrEqual(2);
  for (const reglas of oscuras) {
    expect(reglas).toMatch(/--volver-fondo:\s*color-mix\(in srgb, var\(--color-espresso\) 12%, transparent\)/);
    expect(reglas).toMatch(/--volver-icono:\s*var\(--color-espresso\)/);
    expect(reglas).toMatch(/--volver-borde:\s*transparent/);
  }
  expect(cssMiTaller).toMatch(/html\[data-tema="oscuro"\] \.mi-taller__volver/);
  expect(cssMiTaller).toMatch(/html\[data-theme="dark"\] \.mi-taller__volver/);
  expect(cssMiTaller).toMatch(/@media \(prefers-color-scheme: dark\)[\s\S]*?html:not\(\[data-tema="claro"\], \[data-theme="light"\]\) \.mi-taller__volver/);
  expect(cssMiTaller.match(/\.mi-taller__volver[\s\S]*?\}/)?.[0]).not.toMatch(/#[0-9a-f]{3,8}\b/i);
});

test("Volver prefiere history.back() y solo usa el href si no hubo navegación interna", async () => {
  authMock.reiniciarSimulacion();
  authMock.fijarSesionSimulada({ sesion: true, uid: "u-cliente", rol: "client", nombre: "Cliente Simulado" });
  const perfil = await renderPerfilCliente();
  const volverCliente = perfil.querySelector(".perfil-cliente__volver");
  expect(volverCliente?.className).toBe("barra__volver perfil-cliente__volver");

  tallerMock.reiniciarSimulacion();
  const taller = await renderMiTaller();
  const volver = /** @type {HTMLAnchorElement} */ (taller.querySelector(".mi-taller__volver"));
  // jsdom arranca con history.length = 1; simulamos una pestaña con una navegación previa.
  Object.defineProperty(window.history, "length", { configurable: true, value: 2 });
  const back = jest.spyOn(window.history, "back").mockImplementation(() => {});

  window.sessionStorage.setItem("mixanab:navegaciones-internas", "1");
  const conHistorial = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
  volver.dispatchEvent(conHistorial);
  expect(back).toHaveBeenCalledTimes(1);
  expect(conHistorial.defaultPrevented).toBe(true);

  window.sessionStorage.setItem("mixanab:navegaciones-internas", "0");
  const sinHistorial = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
  volver.dispatchEvent(sinHistorial);
  expect(back).toHaveBeenCalledTimes(1);
  expect(sinHistorial.defaultPrevented).toBe(false);

  back.mockRestore();
});
