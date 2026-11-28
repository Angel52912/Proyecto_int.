// El botón «Editar perfil» es un único componente en el perfil del cliente y en Mi taller.
import { readFileSync } from "node:fs";
import { jest } from "@jest/globals";

jest.unstable_mockModule("../../../apis/config.js", () => ({ USAR_API_SIMULADA: true }));
jest.unstable_mockModule("../../../apis/supabaseClient.js", () => ({ obtenerCliente: () => ({}), obtenerSesion: async () => null }));

const { crearEnlaceEditarPerfil } = await import("../../js/ui/layout.js");
const { renderPerfilCliente } = await import("../../js/features/auth/pages/perfil-cliente.js");
const { renderMiTaller } = await import("../../js/features/workshop/pages/mi-taller.js");
const authMock = await import("../../../apis/api-inicio-sesion/api.mock.js");
const tallerMock = await import("../../../apis/api-mixanab/workshop/api.mock.js");

const esperar = () => new Promise((resolver) => setTimeout(resolver, 0));

test("el botón comparte estilo de tema: borde y texto por variables, sin colores fijos", () => {
  const css = readFileSync(new URL("../../css/components.css", import.meta.url), "utf8");
  const bloques = [...css.matchAll(/\.btn-edit-profile[^{}]*\{([^}]*)\}/g)].map((coincidencia) => coincidencia[1]);
  expect(bloques.length).toBeGreaterThan(0);
  const reglas = bloques.join("\n");

  expect(reglas).toContain("var(--color-borde-fuerte)");
  expect(reglas).toContain("var(--color-texto)");
  expect(reglas).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  expect(reglas).not.toMatch(/\b(?:rgba?|hsla?)\(/i);
});

test("el componente compartido solo cambia el destino según la vista", () => {
  for (const origen of ["perfil", "taller"]) {
    const boton = crearEnlaceEditarPerfil(/** @type {"perfil" | "taller"} */ (origen));
    expect(boton.className).toBe("btn-edit-profile");
    expect(boton.getAttribute("href")).toBe(`#/acceso/perfil?desde=${origen}`);
    expect(boton.textContent).toBe("Editar perfil");
    expect(boton.querySelector("svg")).not.toBeNull();
  }
});

test("el cliente usa el botón compartido en lugar del antiguo botón con clase propia", async () => {
  authMock.reiniciarSimulacion();
  authMock.fijarSesionSimulada({ sesion: true, uid: "u-cliente", rol: "client", nombre: "Cliente Simulado" });
  const pantalla = await renderPerfilCliente();
  await esperar();

  const boton = pantalla.querySelector(".perfil-encabezado .btn-edit-profile");
  expect(boton?.getAttribute("href")).toBe("#/acceso/perfil?desde=perfil");
  expect(boton?.textContent).toBe("Editar perfil");
  expect(pantalla.querySelector(".perfil-encabezado__editar")).toBeNull();
  expect(pantalla.textContent).not.toContain("Editar mi perfil");
});

test("Mi taller lo coloca en la tarjeta principal y quita los dos accesos duplicados", async () => {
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

  const boton = pantalla.querySelector(".mi-taller__perfil .btn-edit-profile");
  expect(boton?.getAttribute("href")).toBe("#/acceso/perfil?desde=taller");
  expect(boton?.textContent).toBe("Editar perfil");
  expect(boton?.closest(".tarjeta__cuerpo")).not.toBeNull();
  expect(pantalla.querySelector('.boton-circular[aria-label="Editar mi taller"]')).toBeNull();
  expect(pantalla.textContent).not.toContain("Editar mi perfil");
  // Lo que sí se queda abajo: tema y cierre de sesión.
  expect(pantalla.textContent).toContain("Tema de color");
  expect(pantalla.textContent).toContain("Cerrar sesión");
});
