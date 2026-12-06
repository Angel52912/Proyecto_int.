// Cierre de sesión: si Supabase no confirma la salida, la sesión sigue activa y no se debe fingir que se cerró.
import { jest } from "@jest/globals";

const signOut = jest.fn();
const mostrarAvisoFlotante = jest.fn();

jest.unstable_mockModule("../../js/features/auth/index.js", () => ({ api: { signOut } }));
jest.unstable_mockModule("../../js/features/auth/guardia.js", () => ({
  destinoPorPerfil: () => "/principal",
  olvidarPerfil: () => {},
  sincronizarSesionSimulada: async () => {},
}));
jest.unstable_mockModule("../../js/features/auth/avatar.js", () => ({ olvidarAvatares: () => {} }));
jest.unstable_mockModule("../../js/ui/aviso-flotante.js", () => ({ mostrarAvisoFlotante }));

const { cerrarSesion, datosAcceso, guardarDatosAcceso } = await import("../../js/features/auth/flujo.js");

describe("cerrar sesión", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    window.location.hash = "#/principal";
    guardarDatosAcceso({ correo: "ana@correo.com", nombre: "Ana" });
  });

  test("si falla el cierre, avisa, no navega y conserva los datos", async () => {
    signOut.mockRejectedValueOnce(new Error("sin red"));

    await cerrarSesion();

    expect(mostrarAvisoFlotante).toHaveBeenCalledWith(expect.stringMatching(/No pudimos cerrar la sesión/), expect.objectContaining({ tono: "error" }));
    expect(window.location.hash).toBe("#/principal");
    expect(datosAcceso().correo).toBe("ana@correo.com");
  });

  test("si el cierre funciona, limpia el flujo y vuelve al acceso", async () => {
    signOut.mockResolvedValueOnce(undefined);

    await cerrarSesion();

    expect(window.location.hash).toBe("#/acceso");
    expect(datosAcceso().correo).toBe("");
  });
});
