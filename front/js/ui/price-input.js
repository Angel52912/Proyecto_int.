// Campo de precio reutilizable: bloquea e/E/+/-, limita el valor a MAX_PRICE y avisa al superarlo.
import { ayudaPrecio, MAX_PRICE, MENSAJE_MAX_PRICE, MIN_PRICE, PLACEHOLDER_PRICE } from "../../../apis/lib/validate.js";
import { crear } from "./dom.js";
import { icono } from "./iconos.js";

const BLOQUEADAS = /[eE+-]/;
const limpiar = (/** @type {string} */ texto) => texto.replace(/[eE+-]/g, "");
const redondear = (/** @type {number} */ numero) => String(Math.round(numero * 100) / 100);

/**
 * @param {{ id: string, etiqueta: string, valor?: string, sustantivo?: string, icono?: string, requerido?: boolean }} opciones
 * @returns {{ campo: HTMLElement, input: HTMLInputElement }}
 */
export function crearPriceInput({ id, etiqueta, valor = "", sustantivo = "precio", icono: nombreIcono = "dinero", requerido = false }) {
  const input = /** @type {HTMLInputElement} */ (
    crear("input", {
      attrs: {
        id,
        type: "number",
        min: String(MIN_PRICE),
        max: String(MAX_PRICE),
        step: "0.01",
        inputmode: "decimal",
        placeholder: PLACEHOLDER_PRICE,
        required: requerido,
        "aria-describedby": `${id}-error ${id}-limite`,
      },
    })
  );
  if (valor !== "") input.value = valor;

  const error = crear("p", { clase: "campo__error", attrs: { id: `${id}-error`, "aria-live": "polite" } });
  const ayuda = ayudaPrecio(sustantivo);
  const limite = crear("p", { clase: "campo__limite", attrs: { id: `${id}-limite`, "aria-live": "polite" }, texto: ayuda });
  // Ícono y control comparten el contenedor relativo; el mensaje queda fuera, debajo del input.
  const campo = crear("div", { clase: "campo", attrs: { "data-campo": id } }, [
    crear("label", { texto: etiqueta, attrs: { for: id } }),
    crear("div", { clase: "field-icon" }, [icono(nombreIcono, { tam: 18 }), input]),
    error,
    limite,
  ]);

  /** @param {boolean} excedido */
  const avisar = (excedido) => {
    limite.textContent = excedido ? MENSAJE_MAX_PRICE : ayuda;
    limite.classList.toggle("campo__limite--aviso", excedido);
    if (excedido) limite.setAttribute("role", "alert");
    else limite.removeAttribute("role");
  };

  /**
   * Sanitiza, limita a MAX_PRICE y actualiza el aviso.
   * @param {boolean} [intento] Flechas/rueda intentaron pasar del máximo aunque el valor ya esté limitado.
   */
  const aplicar = (intento = false) => {
    const limpio = limpiar(input.value);
    if (limpio !== input.value) input.value = limpio;
    const numero = Number(limpio);
    const excedido = limpio !== "" && Number.isFinite(numero) && numero > MAX_PRICE;
    if (excedido || intento) input.value = String(MAX_PRICE);
    avisar(excedido || intento);
  };

  /** @param {number} paso */
  const ajustar = (paso) => {
    const actual = input.value === "" ? 0 : Number(input.value);
    const siguiente = actual + paso;
    if (siguiente <= 0) {
      input.value = "";
      avisar(false);
      return;
    }
    input.value = redondear(siguiente);
    aplicar(siguiente > MAX_PRICE);
  };

  input.addEventListener("keydown", (evento) => {
    if (evento.ctrlKey || evento.metaKey || evento.altKey) return;
    if (["e", "E", "+", "-"].includes(evento.key)) {
      evento.preventDefault();
      return;
    }
    const paso = Number(input.step) > 0 ? Number(input.step) : 1;
    if (evento.key === "ArrowUp") {
      evento.preventDefault();
      ajustar(paso);
    } else if (evento.key === "ArrowDown") {
      evento.preventDefault();
      ajustar(-paso);
    }
  });

  input.addEventListener("beforeinput", (evento) => {
    const dato = /** @type {InputEvent} */ (evento).data;
    if (typeof dato === "string" && BLOQUEADAS.test(dato)) evento.preventDefault();
  });

  input.addEventListener("paste", (evento) => {
    evento.preventDefault();
    input.value = limpiar(evento.clipboardData?.getData("text") ?? "");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  input.addEventListener(
    "wheel",
    (evento) => {
      if (document.activeElement !== input) return;
      evento.preventDefault();
      const paso = Number(input.step) > 0 ? Number(input.step) : 1;
      ajustar(evento.deltaY < 0 ? paso : -paso);
    },
    { passive: false },
  );

  input.addEventListener("input", () => aplicar());

  return { campo, input };
}
