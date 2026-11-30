// Límite compartido de precios (MXN) y componente PriceInput: bloqueo en vivo y aviso accesible.
import { ayudaPrecio, MAX_PRICE, MENSAJE_MAX_PRICE, MIN_PRICE, PLACEHOLDER_PRICE } from "../../../apis/lib/validate.js";
import { fechaDeHoy, validarDatosPresupuesto } from "../../../apis/api-mixanab/quotes/validar.js";
import { validarDatosTaller } from "../../../apis/api-mixanab/workshop/validar.js";
import { erroresDeTaller } from "../../js/features/workshop/pages/taller.js";
import { validarFormularioPresupuesto } from "../../js/features/quotes/pages/enviar-presupuesto.js";
import { crearPriceInput } from "../../js/ui/price-input.js";

/** @param {HTMLInputElement} input */
function teclear(input, valor) {
  input.value = valor;
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

/** @param {HTMLInputElement} input @param {string} texto */
function pegar(input, texto) {
  const evento = new Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(evento, "clipboardData", { value: { getData: () => texto } });
  input.dispatchEvent(evento);
}

/** @param {HTMLInputElement} input @param {string} llave */
function pulsar(input, llave) {
  const evento = new KeyboardEvent("keydown", { key: llave, bubbles: true, cancelable: true });
  input.dispatchEvent(evento);
  return evento.defaultPrevented;
}

describe("PriceInput", () => {
  /** @returns {{ campo: HTMLElement, input: HTMLInputElement, aviso: HTMLElement }} */
  function preparar(opciones = {}) {
    const { campo, input } = crearPriceInput({ id: "precio", etiqueta: "Precio desde (MXN)", ...opciones });
    document.body.append(campo);
    return { campo, input, aviso: /** @type {HTMLElement} */ (campo.querySelector(".campo__limite")) };
  }

  test("atributos, ícono centrado y aviso fuera del contenedor del ícono", () => {
    const { campo, input, aviso } = preparar();
    expect(MIN_PRICE).toBe(1);
    expect(MAX_PRICE).toBe(99999);
    expect(input.getAttribute("type")).toBe("number");
    expect(input.getAttribute("min")).toBe("1");
    expect(input.getAttribute("max")).toBe("99999");
    expect(input.getAttribute("step")).toBe("0.01");
    expect(input.getAttribute("placeholder")).toBe(PLACEHOLDER_PRICE);
    expect(input.getAttribute("aria-describedby")).toContain("precio-limite");
    expect(aviso.textContent).toBe(ayudaPrecio());
    expect(aviso.hidden).toBe(false);
    expect(aviso.classList.contains("campo__limite--aviso")).toBe(false);
    expect(aviso.getAttribute("role")).toBeNull();
    expect(campo.querySelector(".field-icon .icono")).not.toBeNull();
    expect(campo.querySelector(".field-icon .campo__error")).toBeNull();
    expect(campo.querySelector(".field-icon .campo__limite")).toBeNull();
  });

  test("escribir, pegar o superar el máximo limita a 99999 y muestra el aviso", () => {
    const { input, aviso } = preparar();
    teclear(input, "100000");
    expect(input.value).toBe("99999");
    expect(aviso.textContent).toBe(MENSAJE_MAX_PRICE);
    expect(aviso.classList.contains("campo__limite--aviso")).toBe(true);
    expect(aviso.getAttribute("role")).toBe("alert");

    teclear(input, "5000");
    expect(input.value).toBe("5000");
    expect(aviso.textContent).toBe(ayudaPrecio());
    expect(aviso.classList.contains("campo__limite--aviso")).toBe(false);
    expect(aviso.getAttribute("role")).toBeNull();

    pegar(input, "9999999999");
    expect(input.value).toBe("99999");
    expect(aviso.textContent).toBe(MENSAJE_MAX_PRICE);
    expect(aviso.classList.contains("campo__limite--aviso")).toBe(true);

    teclear(input, "99999.99");
    expect(input.value).toBe("99999");
    expect(aviso.textContent).toBe(MENSAJE_MAX_PRICE);
    expect(aviso.classList.contains("campo__limite--aviso")).toBe(true);
  });

  test("bloquea e, E, + y -", () => {
    const { input } = preparar();
    teclear(input, "123");
    for (const llave of ["e", "E", "+", "-"]) {
      expect(pulsar(input, llave)).toBe(true);
      expect(input.value).toBe("123");
    }
    teclear(input, "12e3");
    expect(input.value).toBe("123");
  });

  test("flechas y rueda nunca pasan del máximo", () => {
    const { input, aviso } = preparar();
    teclear(input, "99999");
    expect(pulsar(input, "ArrowUp")).toBe(true);
    expect(input.value).toBe("99999");
    expect(aviso.textContent).toBe(MENSAJE_MAX_PRICE);
    expect(aviso.classList.contains("campo__limite--aviso")).toBe(true);

    expect(pulsar(input, "ArrowDown")).toBe(true);
    expect(input.value).toBe("99998.99");
    expect(aviso.textContent).toBe(ayudaPrecio());
    expect(aviso.classList.contains("campo__limite--aviso")).toBe(false);

    teclear(input, "99999");
    input.focus();
    const rueda = new Event("wheel", { bubbles: true, cancelable: true });
    Object.defineProperty(rueda, "deltaY", { value: -1 });
    input.dispatchEvent(rueda);
    expect(input.value).toBe("99999");
    expect(aviso.textContent).toBe(MENSAJE_MAX_PRICE);
    expect(aviso.classList.contains("campo__limite--aviso")).toBe(true);
  });

  test("cero y 99999 siguen siendo valores válidos; el aviso no aparece", () => {
    const { input, aviso } = preparar();
    teclear(input, "0");
    expect(input.value).toBe("0");
    expect(aviso.textContent).toBe(ayudaPrecio());
    teclear(input, "99999");
    expect(input.value).toBe("99999");
    expect(aviso.textContent).toBe(ayudaPrecio());
  });

  test("la leyenda se adapta al campo y comparte los límites", () => {
    const { aviso: avisoPresupuesto } = preparar({ id: "monto", etiqueta: "Costo (MXN)", sustantivo: "costo" });
    expect(ayudaPrecio()).toBe("El precio debe estar entre $1 y $99,999. Ej. 1500");
    expect(ayudaPrecio("costo")).toBe("El costo debe estar entre $1 y $99,999. Ej. 1500");
    expect(avisoPresupuesto.textContent).toBe(ayudaPrecio("costo"));
  });
});

describe("límite de precio en validaciones y API", () => {
  const hoy = fechaDeHoy();

  test("los dos formularios rechazan más de 99999 y aceptan 99999", () => {
    expect(erroresDeTaller({ cp: "", precio: "99999" })).toEqual({});
    expect(erroresDeTaller({ cp: "", precio: "100000" }).precio).toBe(MENSAJE_MAX_PRICE);
    expect(validarFormularioPresupuesto({ monto: "99999", fecha: hoy, detalle: "" }).datos?.amount_mxn).toBe(99999);
    expect(validarFormularioPresupuesto({ monto: "100000", fecha: hoy, detalle: "" }).errores.monto).toBe(MENSAJE_MAX_PRICE);
  });

  test("las API rechazan más de 99999 aunque se salte el frontend", () => {
    expect(validarDatosTaller({ price_from: 99999 }).price_from).toBe(99999);
    expect(() => validarDatosTaller({ price_from: 100000 })).toThrow(expect.objectContaining({ code: "invalid_input" }));
    expect(() => validarDatosPresupuesto({ amount_mxn: 99999, delivery_date: hoy })).not.toThrow();
    expect(() => validarDatosPresupuesto({ amount_mxn: 100000, delivery_date: hoy })).toThrow(expect.objectContaining({ code: "invalid_input" }));
  });
});
