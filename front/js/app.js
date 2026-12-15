import { USAR_API_SIMULADA } from "../../apis/config.js";
import { analizarHash, crearRouter } from "./router.js";
import { instalarAmpliarFotos } from "./ui/ampliar-foto.js";
import { instalarAvisoConexion } from "./ui/conexion.js";
import { instalarDeteccionEscritorio } from "./ui/escritorio.js";
import { instalarAlternadorVista } from "./ui/vista.js";
import { ocultarCarga } from "./ui/carga.js";
import { instalarInsignias } from "./features/requests/insignias.js";
import { instalarCompletadoAutomatico } from "./features/requests/auto-completar.js";
import { destinoPorPerfil, obtenerPerfilActual } from "./features/auth/guardia.js";
import { obtenerSesion } from "../../apis/supabaseClient.js";
import { rutas as rutasAdmin } from "./features/admin/routes.js";
import { rutas as rutasAuth } from "./features/auth/routes.js";
import { rutas as rutasChat } from "./features/chat/routes.js";
import { rutas as rutasMapa } from "./features/map/routes.js";
import { rutas as rutasPedidos } from "./features/orders/routes.js";
import { rutas as rutasPresupuestos } from "./features/quotes/routes.js";
import { rutas as rutasSolicitudes } from "./features/requests/routes.js";
import { rutas as rutasTaller } from "./features/workshop/routes.js";

/** @type {ReadonlyArray<import("./router.js").Ruta>} */
const rutas = [
  ...rutasAuth,
  ...rutasMapa,
  ...rutasSolicitudes,
  ...rutasChat,
  ...rutasPresupuestos,
  ...rutasPedidos,
  ...rutasTaller,
  ...rutasAdmin,
];

/** Con la API simulada no hay Supabase configurado: no hay sesión. */
const sesionActual = USAR_API_SIMULADA ? async () => null : obtenerSesion;

/** En localhost el service worker se omite (evita caché vieja) salvo con `?sw=1`. */
function registrarServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  const esLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  if (esLocal && new URLSearchParams(window.location.search).get("sw") !== "1") return;
  navigator.serviceWorker.register("./sw.js").catch(() => {
    // La app funciona sin service worker.
  });
}

/**
 * En la portada, espera al perfil antes de pintar: al volver de Google la sesión ya existe y se va
 * directo al producto, sin enseñar la introducción. Si no hay sesión (o tarda demasiado), se muestra.
 */
async function resolverPortadaInicial() {
  if (USAR_API_SIMULADA) return;
  const { ruta } = analizarHash(window.location.hash);
  if (ruta !== "/" && ruta !== "/inicio") return;
  try {
    const perfil = await Promise.race([
      obtenerPerfilActual(),
      new Promise((resolver) => setTimeout(() => resolver(null), 6000)),
    ]);
    // El usuario pudo navegar mientras se comprobaba la sesión: solo se redirige si sigue en la portada.
    const actual = analizarHash(window.location.hash).ruta;
    if (perfil !== null && (actual === "/" || actual === "/inicio")) window.location.hash = `#${destinoPorPerfil(perfil)}`;
  } catch {
    // Sin sesión o sin red: se muestra la introducción.
  }
}

/** @param {HTMLElement} contenedor */
async function arrancar(contenedor) {
  await resolverPortadaInicial();
  crearRouter({ rutas, contenedor, obtenerSesion: sesionActual }).iniciar();
}

const contenedor = document.getElementById("app");
if (contenedor !== null) {
  instalarDeteccionEscritorio();
  instalarInsignias();
  instalarCompletadoAutomatico();
  instalarAmpliarFotos();
  instalarAlternadorVista();
  instalarAvisoConexion();
  registrarServiceWorker();

  // Red de seguridad: una pantalla de carga nunca debe quedar bloqueando la app.
  const redSeguridad = setTimeout(ocultarCarga, 15000);
  // La pantalla de carga sigue visible hasta que el router pinta la primera pantalla definitiva.
  window.addEventListener(
    "mixanab:pantalla",
    () => {
      clearTimeout(redSeguridad);
      ocultarCarga();
    },
    { once: true },
  );

  arrancar(contenedor);
}
