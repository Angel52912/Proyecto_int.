// Pantalla de carga inicial. Vive en index.html para pintarse antes de los módulos y cubre el arranque
// y el regreso de Google, mientras se comprueba la sesión. Se oculta al pintar la primera pantalla.

const ID = "carga";

/** @type {ReturnType<typeof setTimeout> | undefined} */
let redSeguridad;

/** @returns {HTMLElement | null} */
function nodoCarga() {
  return document.getElementById(ID);
}

/** @returns {HTMLElement | null} */
function nodoApp() {
  return document.getElementById("app");
}

/** Muestra la pantalla de carga y marca la app como ocupada. */
export function mostrarCarga() {
  const carga = nodoCarga();
  if (carga !== null) carga.hidden = false;
  const app = nodoApp();
  if (app !== null) {
    app.setAttribute("aria-busy", "true");
    // Mientras la capa cubre la app, nada de detrás debe recibir foco ni clics.
    app.setAttribute("inert", "");
  }
  // Si algo falla sin avisar, la carga no debe quedar bloqueando la app.
  clearTimeout(redSeguridad);
  redSeguridad = setTimeout(ocultarCarga, 12000);
}

/** Oculta la pantalla de carga y libera el estado ocupado de la app. */
export function ocultarCarga() {
  clearTimeout(redSeguridad);
  const carga = nodoCarga();
  if (carga !== null) carga.hidden = true;
  const app = nodoApp();
  if (app !== null) {
    app.setAttribute("aria-busy", "false");
    app.removeAttribute("inert");
  }
}
