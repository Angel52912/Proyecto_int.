// Verificación del código: un fallo al cargar el perfil no debe confundirse con un código incorrecto.
import { jest } from "@jest/globals";
import { ApiError } from "../../../apis/lib/apiError.js";

const verifyEmailCode = jest.fn();
const resendEmailCode = jest.fn();
const continuarTrasEntrar = jest.fn();

jest.unstable_mockModule("../../js/features/auth/index.js", () => ({ api: { verifyEmailCode, resendEmailCode } }));
jest.unstable_mockModule("../../js/features/auth/flujo.js", () => ({ continuarTrasEntrar }));
jest.unstable_mockModule("../../js/features/auth/pages/bienvenida.js", () => ({
  crearPasosRegistro: () => document.createElement("div"),
}));

const { crearPasoCodigo } = await import("../../js/features/auth/pages/codigo.js");

const esperar = () => new Promise((resolver) => setTimeout(resolver, 0));

/** @returns {HTMLElement} */
function pantalla() {
  return crearPasoCodigo({ correo: "ana@correo.com", onCambiarCorreo: () => {}, mostrarPasos: true }).nodo;
}

/**
 * @param {HTMLElement} nodo
 * @returns {HTMLInputElement[]}
 */
function escribir(nodo) {
  const casillas = /** @type {HTMLInputElement[]} */ ([...nodo.querySelectorAll(".codigo input")]);
  [..."123456"].forEach((digito, indice) => {
    casillas[indice].value = digito;
  });
  return casillas;
}

/** @param {HTMLElement} nodo */
async function enviar(nodo) {
  nodo.dispatchEvent(new Event("submit", { cancelable: true }));
  await esperar();
}

afterEach(() => {
  // Limpia la cuenta regresiva del reenvío que arranca cada pantalla.
  window.dispatchEvent(new HashChangeEvent("hashchange"));
});

describe("verificación del código", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  test("un código correcto con fallo de perfil no se marca como inválido ni borra las casillas", async () => {
    verifyEmailCode.mockResolvedValueOnce({});
    continuarTrasEntrar.mockRejectedValueOnce(new Error("sin red"));
    const nodo = pantalla();
    const casillas = escribir(nodo);

    await enviar(nodo);

    const aviso = nodo.querySelector(".acceso__error-codigo");
    expect(aviso?.textContent).toMatch(/no pudimos cargar tu perfil/i);
    expect(aviso?.textContent).not.toMatch(/código no es correcto/i);
    expect(casillas.map((casilla) => casilla.value).join("")).toBe("123456");
    expect(nodo.querySelector(".codigo")?.classList.contains("codigo--error")).toBe(false);
  });

  test("un código incorrecto sí se marca y limpia las casillas", async () => {
    verifyEmailCode.mockRejectedValueOnce(new ApiError("invalid_code"));
    const nodo = pantalla();
    const casillas = escribir(nodo);

    await enviar(nodo);

    expect(nodo.querySelector(".acceso__error-codigo")?.textContent).toMatch(/código/i);
    expect(casillas.every((casilla) => casilla.value === "")).toBe(true);
    expect(nodo.querySelector(".codigo")?.classList.contains("codigo--error")).toBe(true);
  });

  test("reintentar tras fallar el perfil no vuelve a canjear el código", async () => {
    verifyEmailCode.mockResolvedValueOnce({});
    continuarTrasEntrar.mockRejectedValueOnce(new Error("sin red")).mockResolvedValueOnce(undefined);
    const nodo = pantalla();
    escribir(nodo);

    await enviar(nodo);
    await enviar(nodo);

    expect(verifyEmailCode).toHaveBeenCalledTimes(1);
    expect(continuarTrasEntrar).toHaveBeenCalledTimes(2);
  });
});
