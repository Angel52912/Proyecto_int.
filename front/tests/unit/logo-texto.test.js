// El logotipo es solo texto y sale de un único componente: acceso, portada y barras laterales.
import { readFileSync } from "node:fs";
import { jest } from "@jest/globals";

jest.unstable_mockModule("../../../apis/config.js", () => ({ USAR_API_SIMULADA: true }));
jest.unstable_mockModule("../../../apis/supabaseClient.js", () => ({ obtenerCliente: () => ({}), obtenerSesion: async () => null }));

const { crearMarca, crearNavegacion } = await import("../../js/ui/layout.js");
const { renderBienvenida } = await import("../../js/features/auth/pages/bienvenida.js");
const { renderPortada } = await import("../../js/features/auth/pages/portada.js");

/**
 * @param {Element | null} marca
 * @param {{ decorativa?: boolean }} [opciones]
 */
function revisarMarcaTexto(marca, opciones = {}) {
  expect(marca).not.toBeNull();
  const elemento = /** @type {HTMLElement} */ (marca);
  expect(elemento.classList.contains("marca")).toBe(true);
  expect(elemento.textContent).toBe("MiXanab");
  expect(elemento.getAttribute("aria-hidden")).toBe(opciones.decorativa ? "true" : null);

  // Sin ícono, sin cuadro de color y sin SVG: solo las dos palabras.
  expect(elemento.querySelector("svg")).toBeNull();
  expect(elemento.querySelector(".marca__icono")).toBeNull();
  const partes = [...elemento.querySelectorAll("span")].map((span) => span.textContent);
  expect(partes).toEqual(["MiXanab", "Mi", "Xanab"]);
  expect(elemento.querySelector(".marca__nombre-mi")?.textContent).toBe("Mi");
  expect(elemento.querySelector(".marca__nombre-xanab")?.textContent).toBe("Xanab");
}

test("crearMarca genera solo el texto MiXanab y conserva las clases de contexto", () => {
  const acceso = crearMarca();
  expect(acceso.className).toBe("marca acceso__marca");
  expect(acceso.querySelector(".acceso__nombre-mi")).not.toBeNull();
  expect(acceso.querySelector(".acceso__nombre-xanab")).not.toBeNull();
  revisarMarcaTexto(acceso);

  const lateral = crearMarca("nav-inferior", true);
  expect(lateral.className).toBe("marca nav-inferior__marca");
  expect(lateral.querySelector(".nav-inferior__nombre-mi")).not.toBeNull();
  expect(lateral.querySelector(".nav-inferior__nombre-xanab")).not.toBeNull();
  revisarMarcaTexto(lateral, { decorativa: true });
});

test("acceso, portada y barras laterales usan exactamente el mismo logotipo", () => {
  const bienvenida = renderBienvenida();
  const portada = renderPortada();
  const acceso = bienvenida.querySelector(".acceso__marca");
  const portadaMarca = portada.querySelector(".acceso__marca");
  const cliente = crearNavegacion("client", undefined).querySelector(".nav-inferior__marca");
  const artesano = crearNavegacion("craftsman", undefined).querySelector(".nav-inferior__marca");

  for (const marca of [acceso, portadaMarca]) revisarMarcaTexto(marca);
  for (const marca of [cliente, artesano]) revisarMarcaTexto(marca, { decorativa: true });

  expect(acceso?.innerHTML).toBe(portadaMarca?.innerHTML);
  expect(cliente?.innerHTML).toBe(artesano?.innerHTML);

  // La ilustración del zapato no se toca: sigue en la pantalla de acceso.
  const ilustracion = bienvenida.querySelector(".acceso__circulo svg");
  expect(ilustracion).not.toBeNull();
  expect(ilustracion?.querySelectorAll("path")).toHaveLength(5);
});

test("el componente no tiene fondo, borde ni recorte, y usa colores y tipografía del tema", () => {
  const components = readFileSync(new URL("../../css/components.css", import.meta.url), "utf8");
  const marca = components.match(/\.marca\s*\{([^}]*)\}/)?.[1] ?? "";
  const nombre = components.match(/\.marca__nombre\s*\{([^}]*)\}/)?.[1] ?? "";
  const mi = components.match(/\.marca__nombre-mi\s*\{([^}]*)\}/)?.[1] ?? "";
  const xanab = components.match(/\.marca__nombre-xanab\s*\{([^}]*)\}/)?.[1] ?? "";

  expect(marca).toMatch(/background:\s*transparent/);
  expect(marca).toMatch(/border-radius:\s*0/);
  expect(marca).toMatch(/overflow:\s*visible/);
  expect(marca).not.toMatch(/background:\s*var\(/);
  expect(nombre).toMatch(/font-weight:\s*800/);
  expect(nombre).toMatch(/letter-spacing:\s*-0\.02em/);
  expect(nombre).toMatch(/line-height:\s*1/);
  expect(nombre).toMatch(/white-space:\s*nowrap/);
  expect(mi).toContain("var(--brand)");
  expect(xanab).toContain("var(--text)");
  for (const bloque of [marca, nombre, mi, xanab]) {
    expect(bloque).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(bloque).not.toMatch(/\b(?:rgba?|hsla?)\(/i);
  }

  const tokens = readFileSync(new URL("../../css/tokens.css", import.meta.url), "utf8");
  expect(tokens).toMatch(/:root\s*\{[^}]*--brand:\s*var\(--color-cuero\)/s);
  expect(tokens).toMatch(/:root\s*\{[^}]*--text:\s*var\(--color-espresso\)/s);
  expect(tokens).toMatch(/html\[data-tema="oscuro"\]\s*\{[^}]*--brand:/s);
  expect(tokens).toMatch(/@media \(prefers-color-scheme: dark\)[\s\S]*?--brand:/);
  expect(tokens).toMatch(/:root\[data-theme="dark"\]\s*\{[^}]*--brand:\s*#fb8a4a/s);
  expect(tokens).toMatch(/:root\[data-theme="dark"\]\s*\{[^}]*--text:\s*#f4f4f5/s);
});

test("la barra lateral alinea el texto a la izquierda y no lo recorta", () => {
  const layout = readFileSync(new URL("../../css/layout.css", import.meta.url), "utf8");
  const bloques = [...layout.matchAll(/\.nav-inferior__marca\s*\{([^}]*)\}/g)].map((coincidencia) => coincidencia[1]);
  const reglas = bloques.join("\n");
  expect(reglas).toContain("display: none"); // Oculto en móvil.
  expect(reglas).toMatch(/margin:\s*0 0 var\(--espacio-4\)/);
  expect(reglas).toMatch(/font-size:\s*22px/);
  expect(reglas).not.toMatch(/overflow:\s*hidden/);
  expect(reglas).not.toMatch(/text-overflow/);
  expect(reglas).not.toMatch(/margin:\s*0 auto/);
  expect(reglas).not.toMatch(/width:\s*\d+px/);

  const escritorio = readFileSync(new URL("../../css/escritorio.css", import.meta.url), "utf8");
  expect(escritorio).toMatch(/html\[data-escritorio\] \.nav-inferior__marca\s*\{[^}]*padding-left:\s*12px/s);
  const inicioTableta = escritorio.indexOf('html:not([data-escritorio], [data-vista="movil"]) .nav-inferior__marca');
  expect(inicioTableta).toBeGreaterThan(-1);
  expect(escritorio.slice(inicioTableta, inicioTableta + 120)).toMatch(/display:\s*none/);

  const acceso = readFileSync(new URL("../../css/acceso.css", import.meta.url), "utf8");
  expect(acceso).toMatch(/\.acceso__marca\s*\{[^}]*font-size:\s*28px/s);

  const nuevoFront = readFileSync(new URL("../../css/nuevo-front.css", import.meta.url), "utf8");
  expect(nuevoFront).not.toMatch(/\.nav-inferior__marca\s*\{[^}]*background:/s);
});

test("el título y los iconos PWA no usan estrella ni zapato en cuadro", () => {
  const html = readFileSync(new URL("../../../index.html", import.meta.url), "utf8");
  expect(html).toContain("<title>MiXanab</title>");
  expect(html).not.toContain("destello");
  for (const nombre of ["icon-192.png", "icon-512.png"]) {
    const png = readFileSync(new URL(`../../icons/${nombre}`, import.meta.url));
    expect(png.subarray(1, 4).toString()).toBe("PNG");
  }
});
