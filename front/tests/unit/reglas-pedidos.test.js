// Reglas compartidas de pedidos: fechas sin desfase UTC, límites de monto, texto y fotos.
import {
  REGLAS,
  conBloqueo,
  conectarFecha,
  formatearFecha,
  hoyISO,
  limitesFecha,
  parseISO,
  sumarDiasISO,
  validarFecha,
  validarFotos,
  validarMonto,
  validarTexto,
} from "../../js/lib/reglas-pedidos.js";
import { MENSAJE_MAX_PRICE } from "../../../apis/lib/validate.js";

const HOY = "2026-12-13";

describe("fechas de pedidos", () => {
  test("hoy se calcula en la zona de Mérida con formato ISO", () => {
    expect(hoyISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test("parseISO rechaza formatos y días imposibles", () => {
    expect(parseISO("2026-12-13")).toEqual({ y: 2026, mo: 12, d: 13 });
    expect(parseISO("2026-02-31")).toBeNull();
    expect(parseISO("2026-13-01")).toBeNull();
    expect(parseISO("13/12/2026")).toBeNull();
    expect(parseISO("")).toBeNull();
  });

  test("sumar días cruza meses y años sin desfase", () => {
    expect(sumarDiasISO("2026-12-31", 1)).toBe("2027-01-01");
    expect(sumarDiasISO("2026-12-13", -1)).toBe("2026-12-12");
    expect(sumarDiasISO("2026-02-28", 1)).toBe("2026-03-01");
    expect(sumarDiasISO("mal", 1)).toBeNull();
  });

  test("los límites son hoy y hoy + 60 días", () => {
    expect(limitesFecha({ hoy: HOY })).toEqual({ hoy: HOY, min: "2026-12-13", max: "2027-02-11" });
  });

  test("valida hoy, ayer, el último día permitido y fechas imposibles", () => {
    expect(validarFecha("2026-12-12", { hoy: HOY })).toMatchObject({ ok: false, codigo: "pasada" });
    expect(validarFecha("2026-12-13", { hoy: HOY }).ok).toBe(true);
    expect(validarFecha("2027-02-11", { hoy: HOY }).ok).toBe(true);
    expect(validarFecha("2027-02-12", { hoy: HOY })).toMatchObject({ ok: false, codigo: "lejana" });
    expect(validarFecha("2046-01-01", { hoy: HOY })).toMatchObject({ ok: false, codigo: "lejana" });
    expect(validarFecha("2026-02-31", { hoy: HOY })).toMatchObject({ ok: false, codigo: "invalida" });
    expect(validarFecha("", { hoy: HOY })).toMatchObject({ ok: false, codigo: "vacia" });
    expect(validarFecha("", { hoy: HOY, requerida: false }).ok).toBe(true);
  });

  test("respeta la fecha de la fase previa", () => {
    const resultado = validarFecha("2026-12-10", { hoy: "2026-12-01", desde: "2026-12-12" });
    expect(resultado.ok).toBe(false);
    expect(resultado.mensaje).toContain("fase previa (12 dic)");
    expect(validarFecha("2026-12-12", { hoy: "2026-12-01", desde: "2026-12-12" }).ok).toBe(true);
  });

  test("el máximo explica la fecha límite y el año cuando cambia", () => {
    const resultado = validarFecha("2027-02-12", { hoy: HOY });
    expect(resultado.mensaje).toContain("11 feb 2027");
    expect(resultado.mensaje).toContain("máximo 60 días");
    expect(formatearFecha("2026-12-13", HOY)).toBe("13 dic");
    expect(formatearFecha("2027-02-11", HOY)).toBe("11 feb 2027");
  });
});

describe("montos", () => {
  test("acepta enteros y hasta dos decimales dentro del límite", () => {
    expect(validarMonto("80")).toEqual({ ok: true, valor: 80 });
    expect(validarMonto("80.50")).toEqual({ ok: true, valor: 80.5 });
    expect(validarMonto("1,500.25")).toEqual({ ok: true, valor: 1500.25 });
    expect(validarMonto(String(REGLAS.MONTO_MAX))).toEqual({ ok: true, valor: REGLAS.MONTO_MAX });
  });

  test("rechaza vacío, cero, negativos, tres decimales, texto y el excedente", () => {
    expect(validarMonto("").mensaje).toBe("Escribe el monto.");
    expect(validarMonto("0").mensaje).toBe("El monto mínimo es $1.00.");
    expect(validarMonto("-5").ok).toBe(false);
    expect(validarMonto("12.345").mensaje).toBe("Usa solo números, con máximo 2 decimales.");
    expect(validarMonto("abc").ok).toBe(false);
    expect(validarMonto("100000").mensaje).toBe(MENSAJE_MAX_PRICE);
    // El backend es más estricto que los 99,999.99 del documento: manda el límite real.
    expect(validarMonto("99999.99").mensaje).toBe(MENSAJE_MAX_PRICE);
  });
});

describe("textos", () => {
  test("recorta espacios repetidos y cuenta el mínimo de la descripción", () => {
    expect(validarTexto("  hola   mundo ", { min: 10, max: 20, requerido: true })).toEqual({ ok: true, valor: "hola mundo" });
    expect(validarTexto("hola", { min: 10, max: 20, requerido: true }).mensaje).toBe("Cuéntanos un poco más (mínimo 10 caracteres).");
  });

  test("distingue obligatorio de opcional y exige letras o números", () => {
    expect(validarTexto("", { requerido: true, nombre: "La descripción" }).mensaje).toBe("La descripción es obligatorio.");
    expect(validarTexto("", { requerido: false })).toEqual({ ok: true, valor: "" });
    expect(validarTexto("!!!!", { max: 280 }).mensaje).toBe("Escribe letras o números.");
    expect(validarTexto("12345", { max: 280 }).ok).toBe(true);
  });

  test("respeta el máximo de la nota", () => {
    expect(validarTexto("a".repeat(280), { max: 280 }).ok).toBe(true);
    expect(validarTexto("a".repeat(281), { max: 280 }).mensaje).toBe("Máximo 280 caracteres.");
  });
});

describe("fotos", () => {
  const foto = (name, type, size) => ({ name, type, size });

  test("acepta hasta cinco fotos válidas", () => {
    const lista = [foto("a.jpg", "image/jpeg", 1024), foto("b.png", "image/png", 1024)];
    expect(validarFotos(lista)).toEqual({ ok: true, archivos: lista });
    expect(validarFotos([], 5).ok).toBe(true);
  });

  test("rechaza pasarse del máximo, tipos no permitidos y archivos pesados", () => {
    expect(validarFotos([foto("a.jpg", "image/jpeg", 1)], 5).mensaje).toBe("Puedes subir hasta 5 fotos.");
    expect(validarFotos([foto("a.gif", "image/gif", 1)]).mensaje).toBe('"a.gif" no es una imagen válida. Usa JPG, PNG o WebP.');
    expect(validarFotos([foto("a.jpg", "image/jpeg", 6 * 1024 * 1024)]).mensaje).toBe('"a.jpg" pesa más de 5 MB.');
  });
});

describe("conectarFecha", () => {
  test("pone límites, ayuda y mensajes al enfocar y validar", () => {
    const input = /** @type {HTMLInputElement} */ (document.createElement("input"));
    input.type = "date";
    input.required = true;
    const ayuda = document.createElement("p");
    const error = document.createElement("p");
    document.body.append(input, ayuda, error);

    conectarFecha(input, { ayudaEl: ayuda, mensajeEl: error, hoy: HOY });

    expect(input.min).toBe("2026-12-13");
    expect(input.max).toBe("2027-02-11");
    expect(ayuda.textContent).toBe("Puedes elegir desde el 13 dic hasta el 11 feb 2027.");

    input.value = "2026-12-12";
    input.dispatchEvent(new Event("blur"));
    expect(error.textContent).toBe("La fecha no puede ser anterior a hoy.");
    expect(input.getAttribute("aria-invalid")).toBe("true");

    input.value = "2026-12-20";
    input.dispatchEvent(new Event("change"));
    expect(error.textContent).toBe("");
    expect(input.getAttribute("aria-invalid")).toBe("false");

    input.value = "";
    input.dispatchEvent(new Event("blur"));
    expect(error.textContent).toBe("Elige una fecha.");

    input.remove();
    ayuda.remove();
    error.remove();
  });
});

describe("conBloqueo", () => {
  test("deshabilita el botón, conserva el ícono y restaura todo al terminar", async () => {
    const boton = document.createElement("button");
    boton.append(document.createElement("span"), document.createElement("span"));
    boton.children[0].textContent = "✈";
    boton.children[1].textContent = "Enviar";
    let resolver = () => {};
    const tarea = new Promise((listo) => {
      resolver = listo;
    });

    const pendiente = conBloqueo(boton, () => tarea);
    expect(boton.disabled).toBe(true);
    expect(boton.getAttribute("aria-busy")).toBe("true");
    expect(boton.textContent).toBe("Enviando…");

    const segundo = conBloqueo(boton, async () => "no debería correr");
    await expect(segundo).resolves.toBeUndefined();

    resolver("ok");
    await expect(pendiente).resolves.toBe("ok");
    expect(boton.disabled).toBe(false);
    expect(boton.getAttribute("aria-busy")).toBeNull();
    expect(boton.textContent).toBe("✈Enviar");
  });

  test("restaura el botón aunque la tarea falle", async () => {
    const boton = document.createElement("button");
    boton.append(document.createElement("span"));
    boton.children[0].textContent = "Enviar";
    await expect(conBloqueo(boton, async () => { throw new Error("falló"); })).rejects.toThrow("falló");
    expect(boton.disabled).toBe(false);
    expect(boton.textContent).toBe("Enviar");
  });
});
