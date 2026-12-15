// «Cerrar sesión» y «Tema de color»: Perfil del cliente y Mi taller usan el mismo estilo de ajustes
// (Apariencia/Sesión), con confirmación y sin botones de cierre duplicados.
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

/** Comprueba el bloque de ajustes compartido (tema en Apariencia + cierre en Sesión). */
function revisarAjustes(pantalla, ids) {
  const apariencia = pantalla.querySelector(`#${ids.apariencia}`)?.closest(".perfil-seccion");
  const tema = apariencia?.querySelector(".perfil-fila-tema .selector-tema");
  expect(tema?.querySelector(".selector-tema__titulo")?.textContent).toBe("Tema de color");
  expect(tema?.querySelector('[role="radiogroup"]')?.getAttribute("aria-labelledby")).toBe("selector-tema-titulo");
  expect([.../** @type {HTMLElement} */ (tema).querySelectorAll('[role="radio"]')].map((opcion) => opcion.textContent)).toEqual(["Automático", "Claro", "Oscuro"]);

  const fila = pantalla.querySelector(`#${ids.sesion}`)?.closest(".perfil-seccion")?.querySelector(".perfil__fila-salir");
  expect(fila?.textContent).toBe("Cerrar sesión");
  expect(fila?.getAttribute("type")).toBe("button");
  return /** @type {HTMLElement} */ (tema).innerHTML;
}

test("el cliente reparte el tema y el cierre sin perder ningún acceso", async () => {
  authMock.reiniciarSimulacion();
  authMock.fijarSesionSimulada({ sesion: true, uid: "u-cliente", rol: "client", nombre: "Cliente Simulado" });
  const pantalla = await renderPerfilCliente();
  await esperar();

  const contenido = /** @type {HTMLElement} */ (pantalla.querySelector(".perfil-cliente__contenido"));
  expect(contenido?.lastElementChild?.className).toBe("perfil__pie");
  expect(pantalla.querySelector(".acciones-perfil")).toBeNull();

  // Tarjeta de resumen: avatar, «Editar perfil» y «Cerrar sesión» (visible en laptop).
  const resumen = /** @type {HTMLElement} */ (pantalla.querySelector(".perfil-encabezado"));
  expect(resumen?.querySelector(".perfil-encabezado__avatar")).not.toBeNull();
  expect(resumen?.querySelector(".btn-edit-profile")?.textContent).toBe("Editar perfil");
  const salirEscritorio = /** @type {HTMLButtonElement} */ (resumen?.querySelector(".btn-logout.perfil__salir"));
  expect(salirEscritorio?.textContent).toBe("Cerrar sesión");
  expect(salirEscritorio?.getAttribute("type")).toBe("button");

  // Tema dentro del grupo «Apariencia» y en una fila.
  const apariencia = pantalla.querySelector("#perfil-apariencia")?.closest(".perfil-seccion");
  const tema = apariencia?.querySelector(".perfil-fila-tema .selector-tema");
  expect(tema?.querySelector(".selector-tema__titulo")?.textContent).toBe("Tema de color");
  expect(tema?.querySelector('[role="radiogroup"]')?.getAttribute("aria-labelledby")).toBe("selector-tema-titulo");
  expect([.../** @type {HTMLElement} */ (tema).querySelectorAll('[role="radio"]')].map((opcion) => opcion.textContent)).toEqual(["Automático", "Claro", "Oscuro"]);

  // Cierre en la fila de «Sesión» (celular) y acceso rápido en la cabecera.
  const fila = pantalla.querySelector(".perfil__sesion .perfil__fila-salir");
  expect(fila?.textContent).toBe("Cerrar sesión");
  expect(fila?.getAttribute("type")).toBe("button");
  const mini = pantalla.querySelector(".perfil__salir-mini");
  expect(mini?.getAttribute("aria-label")).toBe("Cerrar sesión");
  expect(mini?.getAttribute("type")).toBe("button");
});

test("Mi taller usa el mismo estilo de ajustes que el cliente, sin cierre duplicado fuera de sus accesos", async () => {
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
  expect(cuerpo?.lastElementChild?.className).toBe("perfil__pie");
  expect(pantalla.querySelector(".acciones-perfil")).toBeNull();
  const selector = revisarAjustes(/** @type {HTMLElement} */ (pantalla), { apariencia: "mi-taller-apariencia", sesion: "mi-taller-sesion" });

  // Acceso rápido en la cabecera (móvil) y fila en Sesión; sin botón de escritorio extra.
  expect(pantalla.querySelector(".perfil__salir-mini")?.getAttribute("aria-label")).toBe("Cerrar sesión");
  expect(pantalla.querySelectorAll('[data-accion="cerrar-sesion"]').length).toBe(2);
  expect(pantalla.querySelector(".btn-logout.perfil__salir")).toBeNull();

  authMock.reiniciarSimulacion();
  authMock.fijarSesionSimulada({ sesion: true, uid: "u-cliente", rol: "client", nombre: "Cliente Simulado" });
  const cliente = await renderPerfilCliente();
  await esperar();
  expect(cliente.querySelector(".selector-tema")?.innerHTML).toBe(selector);
});
