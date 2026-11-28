// Mi perfil: el botón circular de Volver solo existe en móvil y usa el historial con respaldo a Inicio.
import { readFileSync } from "node:fs";
import { jest } from "@jest/globals";

jest.unstable_mockModule("../../../apis/config.js", () => ({ USAR_API_SIMULADA: true }));
jest.unstable_mockModule("../../../apis/supabaseClient.js", () => ({ obtenerCliente: () => ({}), obtenerSesion: async () => null }));

const { renderPerfilCliente } = await import("../../js/features/auth/pages/perfil-cliente.js");
const simulacion = await import("../../../apis/api-inicio-sesion/api.mock.js");

const cssPerfil = readFileSync(new URL("../../css/perfil-cliente.css", import.meta.url), "utf8");
const cssLayout = readFileSync(new URL("../../css/layout.css", import.meta.url), "utf8");

test("Volver hereda el círculo de 40×40 y solo se pinta en móvil, por encima del contenido", () => {
  expect(cssLayout).toMatch(/\.barra__volver\s*\{[^}]*width:\s*40px[^}]*height:\s*40px/s);
  expect(cssPerfil).toMatch(/\.perfil-cliente__cabecera\s*\{[^}]*align-items:\s*center[^}]*gap:\s*var\(--espacio-3\)/s);
  expect(cssPerfil).toMatch(/\.perfil-cliente__volver\s*\{\s*display:\s*none/);
  expect(cssPerfil).toMatch(/@media \(max-width: 768px\)[\s\S]*?\.perfil-cliente__volver[\s\S]*?z-index:\s*11/);
});

test("Mi perfil muestra Volver junto al título, con el mismo círculo que las demás pantallas", async () => {
  simulacion.reiniciarSimulacion();
  simulacion.fijarSesionSimulada({ sesion: true, uid: "u-cliente", rol: "client", nombre: "Cliente Simulado" });
  const pantalla = await renderPerfilCliente();

  const titulo = pantalla.querySelector("h1.pantalla__titulo");
  const volver = pantalla.querySelector(".perfil-cliente__volver");
  expect(titulo?.textContent).toBe("Mi perfil");
  expect(volver).not.toBeNull();
  expect(volver?.classList.contains("barra__volver")).toBe(true);
  expect(volver?.getAttribute("href")).toBe("#/principal");
  expect(volver?.getAttribute("aria-label")).toBe("Volver");
  expect(volver?.querySelector("svg")).not.toBeNull();
  // Misma fila: botón y título comparten contenedor, sin barra superior en esta pantalla.
  expect(volver?.parentElement).toBe(titulo?.parentElement);
  expect(pantalla.querySelector(".barra")).toBeNull();
});

test("Volver prefiere history.back() y solo usa el href si no hubo navegación interna", async () => {
  simulacion.reiniciarSimulacion();
  simulacion.fijarSesionSimulada({ sesion: true, uid: "u-cliente", rol: "client", nombre: "Cliente Simulado" });
  const pantalla = await renderPerfilCliente();
  const volver = /** @type {HTMLAnchorElement} */ (pantalla.querySelector(".perfil-cliente__volver"));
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
