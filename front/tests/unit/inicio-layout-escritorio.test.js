import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../css/escritorio.css", import.meta.url), "utf8");

/** Devuelve el cuerpo de la primera regla con ese selector exacto. */
function bloque(selector) {
  const inicio = css.indexOf(selector);
  expect(inicio).toBeGreaterThan(-1);
  return css.slice(inicio, css.indexOf("}", inicio));
}

test("las dos columnas de Inicio arrancan a la misma altura", () => {
  const cuerpo = bloque("html[data-escritorio] .inicio .pantalla__cuerpo {");
  expect(cuerpo).toMatch(/align-items:\s*start/);

  // Un relleno arriba de la columna derecha la hacía empezar más abajo que la izquierda.
  expect(bloque("html[data-escritorio] .inicio__lateral {")).not.toMatch(/\bpadding(-top)?\s*:/);
});
