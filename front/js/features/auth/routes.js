import { REQUIERE_SESION } from "../../ui/sesion.js";
import { soloPara } from "./guardia.js";
import { renderBienvenida } from "./pages/bienvenida.js";
import { renderCodigo } from "./pages/codigo-pantalla.js";
import { renderCompletarPerfil } from "./pages/completar-perfil.js";
import { renderCorreo, renderCrearOpciones } from "./pages/correo.js";
import { renderIntroduccion } from "./pages/introduccion.js";
import { renderPerfilCliente } from "./pages/perfil-cliente.js";
import { renderRol } from "./pages/rol.js";

/** @type {ReadonlyArray<import("../../router.js").Ruta>} */
export const rutas = [
  // Introducción pública: con sesión activa redirige al producto desde la propia página.
  { path: "/", render: renderIntroduccion },
  { path: "/inicio", render: renderIntroduccion },
  // 01–05 · Acceso (CU-01). `/acceso` es RUTA_ACCESO del router.
  { path: "/acceso", render: renderBienvenida },
  { path: "/acceso/codigo", render: renderCodigo },
  // /acceso/crear muestra opciones compactas; /acceso/entrar se usa para el formulario de correo de creación.
  { path: "/acceso/crear", render: renderCrearOpciones() },
  { path: "/acceso/entrar", render: renderCorreo("crear") },
  { path: "/acceso/rol", requiereSesion: REQUIERE_SESION, render: renderRol },
  { path: "/acceso/perfil", requiereSesion: REQUIERE_SESION, render: renderCompletarPerfil },
  { path: "/perfil", requiereSesion: REQUIERE_SESION, render: soloPara(["client"], renderPerfilCliente) },
];
