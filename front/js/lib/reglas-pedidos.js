// Reglas compartidas de los pedidos (navegador): fechas, montos, textos y fotos.
// Los límites que ya existen en apis/ se reutilizan para no duplicar números: si el backend es más
// estricto, manda el backend. Estas validaciones se pueden saltar; el backend vuelve a validar.
import { MAX_FOTOS_SOLICITUD } from "../../../apis/api-mixanab/requests/validar.js";
import { MAX_IMAGEN_BYTES, MAX_PRICE, MENSAJE_MAX_PRICE, MIN_PRICE, TIPOS_IMAGEN } from "../../../apis/lib/validate.js";

export const REGLAS = Object.freeze({
  ZONA: "America/Merida",
  FECHA_MIN_DIAS: 0,
  FECHA_MAX_DIAS: 60,
  MONTO_MIN: MIN_PRICE,
  MONTO_MAX: MAX_PRICE,
  DESC_MIN: 10,
  DESC_MAX: 500,
  NOTA_MAX: 280,
  FOTOS_MAX: MAX_FOTOS_SOLICITUD,
  FOTO_MAX_MB: MAX_IMAGEN_BYTES / (1024 * 1024),
  FOTO_TIPOS: TIPOS_IMAGEN,
});

/** @param {number} n */
const pad = (n) => String(n).padStart(2, "0");
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/**
 * Fecha de hoy en Mérida, formato `YYYY-MM-DD` (no usa UTC).
 * @returns {string}
 */
export function hoyISO() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: REGLAS.ZONA }).format(new Date());
}

/**
 * Convierte `YYYY-MM-DD` en partes; devuelve null si no es una fecha real.
 * @param {string} [iso]
 * @returns {{ y: number, mo: number, d: number } | null}
 */
export function parseISO(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return { y, mo, d };
}

/**
 * Suma (o resta, con días negativos) días a una fecha `YYYY-MM-DD`.
 * @param {string} iso
 * @param {number} dias
 * @returns {string | null}
 */
export function sumarDiasISO(iso, dias) {
  const p = parseISO(iso);
  if (!p) return null;
  const dt = new Date(Date.UTC(p.y, p.mo - 1, p.d + dias));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

/**
 * Formato corto: "12 dic" o "12 dic 2027" si no es el año de `hoy`.
 * @param {string} iso
 * @param {string} [hoy]
 * @returns {string}
 */
export function formatearFecha(iso, hoy = hoyISO()) {
  const p = parseISO(iso);
  if (!p) return "";
  const anioActual = Number(hoy.slice(0, 4));
  return `${p.d} ${MESES[p.mo - 1]}${p.y !== anioActual ? ` ${p.y}` : ""}`;
}

/**
 * Límites de fecha permitidos. `hoy` permite fijar el día en las pruebas.
 * @param {{ minDias?: number, maxDias?: number, hoy?: string }} [opciones]
 * @returns {{ hoy: string, min: string | null, max: string | null }}
 */
export function limitesFecha({ minDias, maxDias, hoy } = {}) {
  const base = parseISO(hoy) ? /** @type {string} */ (hoy) : hoyISO();
  return {
    hoy: base,
    min: sumarDiasISO(base, minDias ?? REGLAS.FECHA_MIN_DIAS),
    max: sumarDiasISO(base, maxDias ?? REGLAS.FECHA_MAX_DIAS),
  };
}

/**
 * Valida una fecha de entrega. `desde` es una fecha mínima extra (por ejemplo la fase anterior).
 * @param {string} valor
 * @param {{ minDias?: number, maxDias?: number, requerida?: boolean, desde?: string | null, hoy?: string }} [opciones]
 * @returns {{ ok: true } | { ok: false, codigo: string, mensaje: string }}
 */
export function validarFecha(valor, { minDias, maxDias, requerida = true, desde, hoy } = {}) {
  const limites = limitesFecha({ minDias, maxDias, hoy });
  const min = limites.min ?? "";
  const max = limites.max ?? "";
  const minimo = desde && parseISO(desde) && desde > min ? desde : min;
  if (!valor) {
    return requerida ? { ok: false, codigo: "vacia", mensaje: "Elige una fecha." } : { ok: true };
  }
  if (!parseISO(valor)) return { ok: false, codigo: "invalida", mensaje: "Escribe una fecha válida." };
  if (valor < minimo) {
    return {
      ok: false,
      codigo: "pasada",
      mensaje:
        desde && desde > min
          ? `Esta fecha no puede ser anterior a la de la fase previa (${formatearFecha(desde, limites.hoy)}).`
          : "La fecha no puede ser anterior a hoy.",
    };
  }
  if (valor > max) {
    return {
      ok: false,
      codigo: "lejana",
      mensaje: `La fecha no puede pasar del ${formatearFecha(max, limites.hoy)} (máximo ${maxDias ?? REGLAS.FECHA_MAX_DIAS} días desde hoy). Elige una más cercana.`,
    };
  }
  return { ok: true };
}

/** @param {number} n */
const dinero = (n) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(n);

/**
 * Monto en pesos: solo dígitos con hasta 2 decimales, entre MONTO_MIN y MONTO_MAX.
 * @param {string | number} valor
 * @returns {{ ok: true, valor: number } | { ok: false, mensaje: string }}
 */
export function validarMonto(valor) {
  const txt = String(valor ?? "").trim().replace(/,/g, "");
  if (txt === "") return { ok: false, mensaje: "Escribe el monto." };
  if (!/^\d+(\.\d{1,2})?$/.test(txt)) return { ok: false, mensaje: "Usa solo números, con máximo 2 decimales." };
  const n = Number(txt);
  if (n < REGLAS.MONTO_MIN) return { ok: false, mensaje: `El monto mínimo es ${dinero(REGLAS.MONTO_MIN)}.` };
  if (n > REGLAS.MONTO_MAX) return { ok: false, mensaje: MENSAJE_MAX_PRICE };
  return { ok: true, valor: n };
}

/**
 * Texto libre: recorta espacios repetidos, exige letras o números y respeta el largo.
 * @param {string} valor
 * @param {{ min?: number, max?: number, nombre?: string, requerido?: boolean }} [opciones]
 * @returns {{ ok: true, valor: string } | { ok: false, mensaje: string }}
 */
export function validarTexto(valor, { min = 0, max, nombre = "Este campo", requerido = false } = {}) {
  const t = String(valor ?? "").replace(/\s+/g, " ").trim();
  if (!t) return requerido ? { ok: false, mensaje: `${nombre} es obligatorio.` } : { ok: true, valor: "" };
  if (t.length < min) return { ok: false, mensaje: `Cuéntanos un poco más (mínimo ${min} caracteres).` };
  if (max && t.length > max) return { ok: false, mensaje: `Máximo ${max} caracteres.` };
  if (!/[\p{L}\p{N}]/u.test(t)) return { ok: false, mensaje: "Escribe letras o números." };
  return { ok: true, valor: t };
}

/**
 * Fotos: máximo permitido, tipo JPG/PNG/WebP y peso máximo por archivo.
 * @param {FileList | File[] | ArrayLike<{ name: string, type: string, size: number }>} lista
 * @param {number} [yaAgregadas]
 * @returns {{ ok: true, archivos: File[] } | { ok: false, mensaje: string }}
 */
export function validarFotos(lista, yaAgregadas = 0) {
  const archivos = Array.from(lista ?? []);
  if (yaAgregadas + archivos.length > REGLAS.FOTOS_MAX) {
    return { ok: false, mensaje: `Puedes subir hasta ${REGLAS.FOTOS_MAX} fotos.` };
  }
  for (const archivo of archivos) {
    if (!REGLAS.FOTO_TIPOS.includes(archivo.type)) {
      return { ok: false, mensaje: `"${archivo.name}" no es una imagen válida. Usa JPG, PNG o WebP.` };
    }
    if (archivo.size > REGLAS.FOTO_MAX_MB * 1024 * 1024) {
      return { ok: false, mensaje: `"${archivo.name}" pesa más de ${REGLAS.FOTO_MAX_MB} MB.` };
    }
  }
  return { ok: true, archivos: /** @type {File[]} */ (archivos) };
}

/**
 * Conecta un `<input type="date">` con límites, ayuda y mensajes. Devuelve la función "revisar".
 * @param {HTMLInputElement} input
 * @param {{
 *   ayudaEl?: HTMLElement | null,
 *   mensajeEl?: HTMLElement | null,
 *   minDias?: number,
 *   maxDias?: number,
 *   requerida?: boolean,
 *   desde?: string | null,
 *   hoy?: string,
 * }} [opciones]
 * @returns {() => ReturnType<typeof validarFecha>}
 */
export function conectarFecha(input, { ayudaEl, mensajeEl, ...opciones } = {}) {
  const aplicarLimites = () => {
    const { min, max } = limitesFecha(opciones);
    if (min) input.min = min;
    if (max) input.max = max;
    if (ayudaEl && min && max) ayudaEl.textContent = `Puedes elegir desde el ${formatearFecha(min, opciones.hoy)} hasta el ${formatearFecha(max, opciones.hoy)}.`;
  };
  const revisar = () => {
    aplicarLimites(); // por si la página estuvo abierta pasada la medianoche
    const resultado = validarFecha(input.value, { ...opciones, requerida: input.required || opciones.requerida === true });
    input.setAttribute("aria-invalid", String(!resultado.ok));
    if (mensajeEl) mensajeEl.textContent = resultado.ok ? "" : resultado.mensaje;
    return resultado;
  };
  aplicarLimites();
  input.addEventListener("focus", aplicarLimites);
  input.addEventListener("change", revisar);
  input.addEventListener("blur", revisar);
  input.addEventListener("input", () => {
    if (input.getAttribute("aria-invalid") === "true") revisar();
  });
  return revisar;
}

/**
 * Evita envíos dobles: deshabilita el botón mientras la tarea está en curso y restaura sus hijos
 * (texto e ícono) al terminar.
 * @template T
 * @param {HTMLButtonElement} boton
 * @param {() => Promise<T>} tarea
 * @returns {Promise<T | undefined>}
 */
export async function conBloqueo(boton, tarea) {
  if (boton.disabled) return undefined;
  const hijos = Array.from(boton.childNodes, (nodo) => nodo.cloneNode(true));
  boton.disabled = true;
  boton.setAttribute("aria-busy", "true");
  const enviando = boton.ownerDocument.createElement("span");
  enviando.textContent = "Enviando…";
  boton.replaceChildren(enviando);
  try {
    return await tarea();
  } finally {
    boton.disabled = false;
    boton.removeAttribute("aria-busy");
    boton.replaceChildren(...hijos);
  }
}

/** Prueba rápida para la consola del navegador: si no aparece "FALLÓ", todo está bien. */
export function autoPruebaReglas() {
  const c = (/** @type {boolean} */ cond, /** @type {string} */ msg) => console.assert(cond, `FALLÓ: ${msg}`);
  const { hoy } = limitesFecha();
  c(validarFecha(hoy).ok, "hoy debe ser válido");
  c(!validarFecha(sumarDiasISO(hoy, -1) ?? "").ok, "ayer no");
  c(validarFecha(sumarDiasISO(hoy, REGLAS.FECHA_MAX_DIAS) ?? "").ok, "el último día permitido sí");
  c(!validarFecha(sumarDiasISO(hoy, REGLAS.FECHA_MAX_DIAS + 1) ?? "").ok, "un día después del máximo no");
  c(!validarFecha("2046-01-01").ok, "2046 no");
  c(!validarFecha("2028-03-12").ok, "12 mar 2028 no");
  c(!validarFecha("").ok, "vacía no");
  c(!validarFecha("2026-02-31").ok, "fecha imposible no");
  c(validarMonto("80").ok && validarMonto("80.50").ok && validarMonto("99999").ok, "montos válidos");
  c(!validarMonto("0").ok && !validarMonto("-5").ok && !validarMonto("12.345").ok, "montos inválidos");
  c(!validarMonto("abc").ok && !validarMonto("100000").ok, "montos inválidos (texto y máximo)");
  c(!validarTexto("hola", { min: 10, max: 500, requerido: true }).ok, "texto corto no");
  console.log("autoPruebaReglas terminó");
}
