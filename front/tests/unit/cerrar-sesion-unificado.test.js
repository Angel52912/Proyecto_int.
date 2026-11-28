// «Cerrar sesión» y «Tema de color» comparten bloque, estilo y posición en cliente y artesano.
import { readFileSync } from "node:fs";
import { jest } from "@jest/globals";

jest.unstable_mockModule("../../../apis/config.js", () => ({ USAR_API_SIMULADA: true }));
jest.unstable_mockModule("../../../apis/supabaseClient.js", () => ({ obtenerCliente: () => ({}), obtenerSesion: async () => null }));

const { crearBotonCerrarSesion } = await import("../../js/ui/layout.js");
const { renderPerfilCliente } = await import("../../js/features/auth/pages/perfil-cliente.js");
const { renderMiTaller } = await import("../../js/features/workshop/pages/mi-taller.js");
const authMock = await import("../../../apis/api-inicio-sesion/api.mock.js");
const tallerMock = await import("../../../apis/api-mixanab/workshop/api.mock.js");

const esperar = () => new Promise((resolver) => setTimeout(resolver, 0));

test("el estilo compartido es de ancho completo, usa variables de tema y no colores fijos", () => {
  const css = readFileSync(new URL("../../css/components.css", import.meta.url), "utf8");
  const bloques = [...css.matchAll(/\.(?:btn-logout|acciones-perfil)[^{}]*\{([^}]*)\}/g)].map((coincidencia) => coincidencia[1]);
  expect(bloques.length).toBeGreaterThan(1);
  const reglas = bloques.join("\n");

  expect(css).toMatch(/\.btn-logout\s*\{[^}]*width:\s*100%/s);
  expect(css).toMatch(/\.btn-logout\s*\{[^}]*margin-top:\s*var\(--espacio-4\)/s);
  expect(reglas).toContain("var(--color-borde-fuerte)");
  expect(reglas).toContain("var(--color-error)");
  expect(reglas).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  expect(reglas).not.toMatch(/\b(?:rgba?|hsla?)\(/i);
  for (const hoja of ["components.css", "perfil-cliente.css", "mi-taller.css", "escritorio.css"]) {
    const texto = readFileSync(new URL(`../../css/${hoja}`, import.meta.url), "utf8");
    expect(texto).not.toContain(".perfil-salir");
  }
});

test("el botón compartido solo necesita el manejador de cierre", () => {
  const alCerrar = jest.fn();
  const boton = crearBotonCerrarSesion(alCerrar);

  expect(boton.tagName).toBe("BUTTON");
  expect(boton.className).toBe("btn-logout");
  expect(boton.getAttribute("type")).toBe("button");
  expect(boton.textContent).toBe("Cerrar sesión");
  boton.click();
  expect(alCerrar).toHaveBeenCalledTimes(1);
});

async function revisarPantalla(pantalla) {
  const bloque = pantalla.querySelector(".acciones-perfil");
  expect(bloque).not.toBeNull();
  const hijos = [.../** @type {HTMLElement} */ (bloque).children];
  expect(hijos.map((hijo) => hijo.className)).toEqual(["selector-tema", "btn-logout"]);

  // «Tema de color» es el mismo componente en ambas vistas, sin cambios.
  const selector = /** @type {HTMLElement} */ (bloque.querySelector(".selector-tema"));
  const grupo = selector.querySelector('[role="group"]');
  expect(selector.querySelector(".selector-tema__titulo")?.textContent).toBe("Tema de color");
  expect(grupo?.getAttribute("aria-labelledby")).toBe("selector-tema-titulo");
  expect([.../** @type {HTMLElement} */ (grupo).children].map((opcion) => opcion.textContent)).toEqual(["Automático", "Claro", "Oscuro"]);

  const logout = /** @type {HTMLButtonElement} */ (bloque.querySelector(".btn-logout"));
  expect(logout.textContent).toBe("Cerrar sesión");
  expect(logout.getAttribute("type")).toBe("button");
  expect(pantalla.querySelector(".perfil-salir")).toBeNull();
  return { selector: selector.innerHTML, logout };
}

test("el cliente deja tema y cierre al final, en el bloque compartido", async () => {
  authMock.reiniciarSimulacion();
  authMock.fijarSesionSimulada({ sesion: true, uid: "u-cliente", rol: "client", nombre: "Cliente Simulado" });
  const pantalla = await renderPerfilCliente();
  await esperar();

  const contenido = pantalla.querySelector(".perfil-cliente__contenido");
  expect(contenido?.lastElementChild?.className).toBe("acciones-perfil");
  await revisarPantalla(/** @type {HTMLElement} */ (pantalla));
});

test("Mi taller usa el mismo bloque final, sin botones de cierre duplicados", async () => {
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
  await tallerMock.publishMyWorkshop();

  const pantalla = await renderMiTaller();
  await esperar();

  const cuerpo = pantalla.querySelector(".pantalla__cuerpo");
  expect(cuerpo?.lastElementChild?.className).toBe("acciones-perfil");
  const { selector } = await revisarPantalla(/** @type {HTMLElement} */ (pantalla));

  authMock.reiniciarSimulacion();
  authMock.fijarSesionSimulada({ sesion: true, uid: "u-cliente", rol: "client", nombre: "Cliente Simulado" });
  const cliente = await renderPerfilCliente();
  await esperar();
  expect(cliente.querySelector(".selector-tema")?.innerHTML).toBe(selector);
});
