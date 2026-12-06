// Estado del flujo de acceso (CU-01) entre pantallas: correo pendiente de verificar y nombre capturado al crear la
// cuenta. Vive en memoria y en sessionStorage (sobrevive a recargar), nunca en la URL.
import { mostrarAvisoFlotante } from "../../ui/aviso-flotante.js";
import { ir } from "../../ui/dom.js";
import { olvidarAvatares } from "./avatar.js";
import { destinoPorPerfil, olvidarPerfil, sincronizarSesionSimulada } from "./guardia.js";
import { api } from "./index.js";

const CLAVE = "mixanab:acceso";

/** @typedef {{ correo: string, nombre: string, modo: "crear" | "entrar" }} DatosAcceso */

/** @type {DatosAcceso} */
let datos = leer();

/** @returns {DatosAcceso} */
function leer() {
  try {
    const guardado = JSON.parse(globalThis.sessionStorage?.getItem(CLAVE) ?? "null");
    if (guardado && typeof guardado.correo === "string" && typeof guardado.nombre === "string") {
      return {
        correo: guardado.correo,
        nombre: guardado.nombre,
        modo: guardado.modo === "entrar" ? "entrar" : "crear",
      };
    }
  } catch {
    // Sin almacenamiento (modo privado): solo en memoria.
  }
  return { correo: "", nombre: "", modo: "crear" };
}

/** @returns {DatosAcceso} */
export function datosAcceso() {
  return { ...datos };
}

/** @param {Partial<DatosAcceso>} cambios */
export function guardarDatosAcceso(cambios) {
  datos = { ...datos, ...cambios };
  try {
    globalThis.sessionStorage?.setItem(CLAVE, JSON.stringify(datos));
  } catch {
    // Sin almacenamiento: se queda en memoria.
  }
}

/** Borra el correo y el nombre del flujo (al terminar o al cerrar sesión). */
export function limpiarDatosAcceso() {
  datos = { correo: "", nombre: "", modo: "crear" };
  try {
    globalThis.sessionStorage?.removeItem(CLAVE);
  } catch {
    // Nada que borrar.
  }
}

/**
 * Tras iniciar sesión (código o Google): lee el perfil y lleva al usuario a elegir rol, completar su perfil o su inicio.
 * Si mientras carga el perfil el usuario ya abrió otra pantalla, no se le arrastra: la navegación que hizo gana.
 * @returns {Promise<void>}
 */
export async function continuarTrasEntrar() {
  const origen = window.location.hash;
  olvidarPerfil();
  const perfil = await api.getMyProfile();
  if (window.location.hash !== origen) return;
  await sincronizarSesionSimulada({ sesion: true, rol: perfil.role });
  if (window.location.hash !== origen) return;
  ir(destinoPorPerfil(perfil));
}

/**
 * Cierra la sesión y vuelve a la Bienvenida. Si el cierre falla, la sesión sigue activa: se avisa y no se
 * navega, para no dejar al usuario creyendo que salió cuando en realidad sigue dentro.
 * @returns {Promise<void>}
 */
export async function cerrarSesion() {
  try {
    await api.signOut();
  } catch {
    mostrarAvisoFlotante("No pudimos cerrar la sesión. Revisa tu conexión e intenta de nuevo.", {
      tono: "error",
      detalle: "Tu cuenta sigue abierta en este dispositivo.",
    });
    return;
  }
  olvidarPerfil();
  olvidarAvatares();
  limpiarDatosAcceso();
  try {
    await sincronizarSesionSimulada({ sesion: false });
  } finally {
    // La sesión ya se cerró: aunque falle el simulado, hay que salir de las pantallas privadas.
    ir("/acceso");
  }
}
