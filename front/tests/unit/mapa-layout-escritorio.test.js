import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../css/escritorio.css", import.meta.url), "utf8");

/** Devuelve el cuerpo de la primera regla con ese selector exacto. */
function bloque(selector) {
  const inicio = css.indexOf(selector);
  expect(inicio).toBeGreaterThan(-1);
  return css.slice(inicio, css.indexOf("}", inicio));
}

test("en PC el mapa mide la ventana y no crece con la lista", () => {
  const mapa = bloque("html[data-escritorio] .mapa {");
  expect(mapa).toMatch(/height:\s*100dvh/);
  expect(mapa).toMatch(/overflow:\s*hidden/);

  const cuerpo = bloque("html[data-escritorio] .mapa > .pantalla__cuerpo {");
  expect(cuerpo).toMatch(/height:\s*100%/);
  expect(cuerpo).toMatch(/min-height:\s*0/);
});

test("la lista se desplaza por dentro y el mapa queda aparte", () => {
  const lateral = bloque("html[data-escritorio] .mapa__lateral {");
  // El botón de abrir/cerrar queda fuera del panel: debe seguir visible cuando la lista está oculta.
  expect(lateral).toMatch(/overflow:\s*visible/);
  expect(lateral).toMatch(/min-height:\s*0/);

  const lista = bloque("html[data-escritorio] .mapa__lista {");
  expect(lista).toMatch(/overflow-y:\s*auto/);
  expect(lista).toMatch(/min-height:\s*0/);
});
