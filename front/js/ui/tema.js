// Tema de color: Automático (sigue al sistema), Claro u Oscuro. Se guarda en este dispositivo.
// El script front/js/antes-de-pintar.js aplica la preferencia antes de pintar para que no parpadee.
import { crear } from "./dom.js";

export const CLAVE_TEMA = "mixanab-tema";

/** @typedef {"auto" | "claro" | "oscuro"} Tema */

const OPCIONES = /** @type {ReadonlyArray<{ valor: Tema, texto: string }>} */ ([
  { valor: "auto", texto: "Automático" },
  { valor: "claro", texto: "Claro" },
  { valor: "oscuro", texto: "Oscuro" },
]);

/** @returns {Tema} */
export function obtenerTema() {
  try {
    const guardado = globalThis.localStorage?.getItem(CLAVE_TEMA);
    return guardado === "claro" || guardado === "oscuro" ? guardado : "auto";
  } catch {
    return "auto";
  }
}

/**
 * Aplica y guarda el tema: `<html data-tema>` solo existe cuando se fuerza Claro u Oscuro.
 * @param {Tema} tema
 */
export function aplicarTema(tema) {
  const raiz = document.documentElement;
  if (tema === "auto") delete raiz.dataset.tema;
  else raiz.dataset.tema = tema;
  try {
    if (tema === "auto") globalThis.localStorage?.removeItem(CLAVE_TEMA);
    else globalThis.localStorage?.setItem(CLAVE_TEMA, tema);
  } catch {
    // Sin almacenamiento (modo privado): el tema dura solo esta visita.
  }
}

/**
 * Selector de tema (tres botones, uno marcado) para las pantallas de perfil. Se presenta como un
 * grupo de opciones (radiogroup) y conserva la lógica de guardado y aplicación del tema.
 * @returns {HTMLElement}
 */
export function crearSelectorTema() {
  const actual = obtenerTema();
  const botonDe = (/** @type {Tema} */ valor) => botones[OPCIONES.findIndex((o) => o.valor === valor)];
  /** @param {Tema} valor */
  const seleccionar = (valor) => {
    aplicarTema(valor);
    for (const boton of botones) {
      const elegido = boton === botonDe(valor);
      boton.setAttribute("aria-checked", String(elegido));
      boton.tabIndex = elegido ? 0 : -1;
    }
  };
  const botones = OPCIONES.map((opcion) =>
    crear("button", {
      clase: "selector-tema__opcion",
      texto: opcion.texto,
      attrs: {
        type: "button",
        role: "radio",
        "aria-checked": String(opcion.valor === actual),
        tabindex: opcion.valor === actual ? 0 : -1,
        "data-tema": opcion.valor,
      },
      on: {
        click: () => seleccionar(opcion.valor),
        keydown: (evento) => {
          // Flechas: cambian de opción como en un grupo de radios real.
          const salto =
            evento.key === "ArrowRight" || evento.key === "ArrowDown"
              ? 1
              : evento.key === "ArrowLeft" || evento.key === "ArrowUp"
                ? -1
                : 0;
          if (salto === 0) return;
          evento.preventDefault();
          const indice = OPCIONES.findIndex((o) => o.valor === opcion.valor);
          const siguiente = OPCIONES[(indice + salto + OPCIONES.length) % OPCIONES.length];
          seleccionar(siguiente.valor);
          botonDe(siguiente.valor).focus();
        },
      },
    }),
  );
  return crear("div", { clase: "selector-tema" }, [
    crear("p", { clase: "selector-tema__titulo", texto: "Tema de color", attrs: { id: "selector-tema-titulo" } }),
    crear("div", { clase: "selector-tema__opciones", attrs: { role: "radiogroup", "aria-labelledby": "selector-tema-titulo" } }, botones),
  ]);
}
