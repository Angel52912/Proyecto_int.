// Filtros de talleres: con el panel abierto, la barra superior no debe quedar como una franja clara
// recortada sobre el fondo oscurecido (talleres.css).
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../css/talleres.css", import.meta.url), "utf8");

test("la barra de talleres conserva su degradado cuando los filtros están cerrados", () => {
  expect(css).toMatch(
    /\.pantalla\.talleres > \.barra\s*\{[^}]*background:\s*linear-gradient\([^}]*var\(--color-hueso\)[\s\S]*?\}/,
  );
});

test("al abrir los filtros la barra se funde con el velo oscuro en vez de quedar blanca", () => {
  expect(css).toMatch(
    /\.pantalla\.talleres > \.barra::before\s*\{[^}]*background:\s*color-mix\(in srgb, var\(--color-hueso\) 80%, #000\)[^}]*opacity:\s*0[^}]*\}/s,
  );
  expect(css).toMatch(
    /\.pantalla\.talleres--filtros-abiertos > \.barra::before\s*\{[^}]*opacity:\s*1[^}]*\}/s,
  );
});

test("con movimiento reducido el velo de la barra aparece sin transición", () => {
  expect(css).toMatch(
    /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.pantalla\.talleres > \.barra::before\s*\{[^}]*transition:\s*none[^}]*\}/s,
  );
});
