// El logotipo (acceso, portada y barras laterales) sale de un único componente y usa el zapato completo.
import { readFileSync } from "node:fs";
import { jest } from "@jest/globals";

jest.unstable_mockModule("../../../apis/config.js", () => ({ USAR_API_SIMULADA: true }));
jest.unstable_mockModule("../../../apis/supabaseClient.js", () => ({ obtenerCliente: () => ({}), obtenerSesion: async () => null }));

const { crearMarca, crearNavegacion } = await import("../../js/ui/layout.js");
const { renderBienvenida } = await import("../../js/features/auth/pages/bienvenida.js");
const { renderPortada } = await import("../../js/features/auth/pages/portada.js");

const ZAPATO = "M8 3h5v7.5c0 1.2.7 2.3 1.8 2.8l4.1 1.9c1.5.7 2.4 2.2 2.4 3.8v.5H3.2a1.2 1.2 0 0 1-1.2-1.2V15c0-2.2 1.4-4.1 3.5-4.8L8 9V3z";
const ESTRELLA_CALIFICACION = "M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.4l-5.6 2.9 1.1-6.2L3 9.7l6.2-.9z";

/**
 * @param {Element | null} marca
 * @param {{ decorativa?: boolean }} [opciones]
 */
function revisarMarca(marca, opciones = {}) {
  expect(marca).not.toBeNull();
  const elemento = /** @type {HTMLElement} */ (marca);
  expect(elemento.classList.contains("marca")).toBe(true);
  expect(elemento.textContent).toBe("MiXanab");
  expect(elemento.getAttribute("aria-hidden")).toBe(opciones.decorativa ? "true" : null);

  const svg = elemento.querySelector(".marca__icono svg");
  expect(svg).not.toBeNull();
  expect(svg?.getAttribute("viewBox")).toBe("0 0 24 24");
  expect(svg?.getAttribute("width")).toBe("36");
  expect(svg?.getAttribute("height")).toBe("36");
  expect(svg?.getAttribute("stroke")).toBe("currentColor");
  expect(svg?.querySelector("path")?.getAttribute("d")).toBe(ZAPATO);
  expect(elemento.innerHTML).not.toContain("destello");
}

test("crearMarca dibuja el zapato y conserva las clases de cada contexto", () => {
  const acceso = crearMarca();
  expect(acceso.className).toBe("marca acceso__marca");
  expect(acceso.querySelector(".acceso__logo")).not.toBeNull();
  expect(acceso.querySelector(".acceso__nombre-xanab")).not.toBeNull();
  revisarMarca(acceso);

  const lateral = crearMarca("nav-inferior", true);
  expect(lateral.className).toBe("marca nav-inferior__marca");
  expect(lateral.querySelector(".nav-inferior__logo")).not.toBeNull();
  expect(lateral.querySelector(".nav-inferior__nombre")).not.toBeNull();
  revisarMarca(lateral, { decorativa: true });
});

test("acceso y portada comparten la misma marca y conservan la estrellita de la ilustración", () => {
  const bienvenida = renderBienvenida();
  const portada = renderPortada();
  const acceso = bienvenida.querySelector(".acceso__marca");
  const portadaMarca = portada.querySelector(".acceso__marca");
  revisarMarca(acceso);
  revisarMarca(portadaMarca);
  expect(acceso?.outerHTML).toBe(portadaMarca?.outerHTML);

  // La estrellita de calificación de la ilustración derecha es otra cosa: sigue rellena y con su trazo.
  const estrellita = bienvenida.querySelector(".acceso__flotante--estrella svg");
  expect(estrellita).not.toBeNull();
  expect(estrellita?.getAttribute("fill")).toBe("currentColor");
  expect(estrellita?.querySelector("path")?.getAttribute("d")).toBe(ESTRELLA_CALIFICACION);
});

test("las barras laterales de cliente y artesano usan el mismo zapato", () => {
  for (const rol of /** @type {const} */ (["client", "craftsman"])) {
    const nav = crearNavegacion(rol, undefined);
    revisarMarca(nav.querySelector(".nav-inferior__marca"), { decorativa: true });
  }
});

test("el estilo usa variables de tema, separación de 10 px y no recorta el zapato", () => {
  const components = readFileSync(new URL("../../css/components.css", import.meta.url), "utf8");
  const marca = components.match(/\.marca\s*\{([^}]*)\}/)?.[1] ?? "";
  const cuadro = components.match(/\.marca__icono\s*\{([^}]*)\}/)?.[1] ?? "";
  expect(marca).toMatch(/display:\s*flex/);
  expect(marca).toMatch(/align-items:\s*center/);
  expect(marca).toMatch(/gap:\s*10px/);
  expect(cuadro).toContain("var(--color-cuero)");
  expect(cuadro).toContain("var(--color-sobre-color)");
  expect(cuadro).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  expect(cuadro).not.toMatch(/\b(?:rgba?|hsla?)\(/i);

  const acceso = readFileSync(new URL("../../css/acceso.css", import.meta.url), "utf8");
  const ilustracion = acceso.match(/\.acceso__ilustracion\s*\{([^}]*)\}/)?.[1] ?? "";
  expect(ilustracion).not.toMatch(/overflow:\s*hidden/);

  const iconos = readFileSync(new URL("../../js/ui/iconos.js", import.meta.url), "utf8");
  expect(iconos).not.toContain("destello:");
});

test("el título y los iconos PWA no llevan la estrella del logo", () => {
  const html = readFileSync(new URL("../../../index.html", import.meta.url), "utf8");
  expect(html).toContain("<title>MiXanab</title>");
  expect(html).not.toContain("destello");
  for (const nombre of ["icon-192.png", "icon-512.png"]) {
    const png = readFileSync(new URL(`../../icons/${nombre}`, import.meta.url));
    expect(png.subarray(1, 4).toString()).toBe("PNG");
  }
});
