// Perfil del cliente (pestaña Perfil de la navegación inferior): resumen de la cuenta, datos privados,
// actividad, apariencia y cierre de sesión. La edición usa la pantalla 05 · Completar perfil (CU-01)
// con `?desde=perfil`. En laptop el resumen queda fijo a la izquierda y el resto en una columna a la derecha.
import { crear, enlace } from "../../../ui/dom.js";
import { cargarEn, crearVacio } from "../../../ui/estados.js";
import { icono } from "../../../ui/iconos.js";
import { confirmar } from "../../../ui/confirmar.js";
import { crearBotonCerrarSesion, crearBotonVolver, crearEnlaceEditarPerfil, crearInsignia, crearPantalla } from "../../../ui/layout.js";
import { crearAvatar } from "../avatar.js";
import { cerrarSesion } from "../flujo.js";
import { crearSelectorTema } from "../../../ui/tema.js";
import { api } from "../index.js";

/** Pide confirmación (con Cancelar como foco inicial) y solo entonces cierra la sesión existente. */
async function pedirCerrarSesion() {
  const confirmado = await confirmar({
    titulo: "¿Cerrar sesión?",
    mensaje: "Para volver a entrar necesitarás tu correo o tu cuenta de Google.",
    aceptar: "Cerrar sesión",
    cancelar: "Cancelar",
    peligro: true,
  });
  if (confirmado) await cerrarSesion();
}

/**
 * Fila de dato de solo lectura ("Edad · 21 años").
 * @param {string} nombreIcono
 * @param {string} etiqueta
 * @param {string | null | undefined} valor
 */
function crearDato(nombreIcono, etiqueta, valor) {
  return crear("li", { clase: "perfil-dato" }, [
    crear("span", { clase: "perfil-dato__icono", attrs: { "aria-hidden": "true" } }, [icono(nombreIcono, { tam: 18 })]),
    crear("span", { clase: "perfil-dato__etiqueta", texto: etiqueta }),
    crear("span", { clase: `perfil-dato__valor${valor ? "" : " perfil-dato__valor--vacio"}`, texto: valor || "Sin capturar" }),
  ]);
}

/**
 * Opción del menú que lleva a otra pantalla.
 * @param {string} ruta
 * @param {string} nombreIcono
 * @param {string} texto
 */
function crearOpcion(ruta, nombreIcono, texto) {
  return crear("li", {}, [
    enlace(ruta, { clase: "perfil-opcion" }, [
      crear("span", { clase: "perfil-dato__icono", attrs: { "aria-hidden": "true" } }, [icono(nombreIcono, { tam: 18 })]),
      crear("span", { clase: "perfil-opcion__texto", texto }),
      icono("adelante", { tam: 18, clase: "tarjeta__flecha" }),
    ]),
  ]);
}

/**
 * Grupo de ajustes con título y lista (Cuenta, Actividad, Apariencia, Sesión).
 * @param {string} id
 * @param {string} titulo
 * @param {Node | Node[]} contenido
 * @param {string} [clase]
 */
function crearGrupo(id, titulo, contenido, clase = "") {
  const hijos = Array.isArray(contenido) ? contenido : [contenido];
  return crear("section", { clase: ["perfil-seccion", clase].filter(Boolean).join(" "), attrs: { "aria-labelledby": id } }, [
    crear("h2", { clase: "perfil-seccion__titulo", texto: titulo, attrs: { id } }),
    ...hijos,
  ]);
}

/** @param {{ perfil: any, privados: any | null } | null} datos `null` = sin sesión. */
function pintar(datos) {
  if (datos === null) {
    return crearVacio("Inicia sesión para ver tu perfil, tus pedidos y tus avisos.", enlace("/acceso", { clase: "boton", texto: "Iniciar sesión" }), { icono: "perfil" });
  }
  const { perfil, privados } = datos;

  const salirEscritorio = crearBotonCerrarSesion(pedirCerrarSesion);
  salirEscritorio.classList.add("perfil__salir");

  const resumen = crear("aside", { clase: "perfil-encabezado", attrs: { "aria-label": "Resumen de la cuenta" } }, [
    crearAvatar({ nombre: perfil.full_name, avatarPath: perfil.avatar_path, clase: "perfil-encabezado__avatar" }),
    crear("div", { clase: "perfil-encabezado__id" }, [
      crear("h2", { clase: "perfil-encabezado__nombre", texto: perfil.full_name || "Sin nombre" }),
      crearInsignia("Cliente", "cuero"),
    ]),
    crearEnlaceEditarPerfil("perfil"),
    salirEscritorio,
  ]);

  const cuenta = crearGrupo("perfil-mis-datos", "Cuenta", [
    crear("ul", { clase: "perfil-lista" }, [
      crearDato("calendario", "Edad", privados?.age ? `${privados.age} años` : null),
      crearDato("mapa", "Dirección", privados?.address),
    ]),
    crear("p", { clase: "perfil-seccion__nota" }, [icono("escudo", { tam: 14 }), crear("span", { texto: "Solo tú ves estos datos; los talleres no." })]),
  ]);

  const actividad = crearGrupo("perfil-accesos", "Actividad", [
    crear("ul", { clase: "perfil-lista" }, [crearOpcion("/pedidos", "pedidos", "Mis pedidos"), crearOpcion("/avisos", "campana", "Avisos")]),
  ]);

  const apariencia = crearGrupo("perfil-apariencia", "Apariencia", [
    crear("div", { clase: "perfil-lista" }, [crear("div", { clase: "perfil-fila-tema" }, [crearSelectorTema()])]),
  ]);

  const salirMovil = crear("button", {
    clase: "perfil-opcion perfil__fila-salir",
    attrs: { type: "button", "data-accion": "cerrar-sesion" },
    on: { click: pedirCerrarSesion },
  });
  salirMovil.append(
    crear("span", { clase: "perfil-dato__icono", attrs: { "aria-hidden": "true" } }, [icono("salir", { tam: 18 })]),
    crear("span", { clase: "perfil-opcion__texto", texto: "Cerrar sesión" }),
  );

  const sesion = crearGrupo(
    "perfil-sesion",
    "Sesión",
    crear("ul", { clase: "perfil-lista" }, [crear("li", {}, [salirMovil])]),
    "perfil__sesion",
  );

  return [
    resumen,
    crear("div", { clase: "perfil-cliente__ajustes" }, [cuenta, actividad, apariencia, sesion]),
    crear("footer", { clase: "perfil__pie", texto: "MiXanab · Mérida, Yuc." }),
  ];
}

/** @returns {Promise<Node>} */
export async function renderPerfilCliente() {
  const contenido = crear("div", { clase: "perfil-cliente__contenido" });
  const pantalla = crearPantalla({ rol: "client", activa: "perfil", clase: "perfil-cliente" }, [
    crear("div", { clase: "perfil-cliente__cabecera" }, [
      // Mismo componente que Mi taller: history.back() con #/principal de respaldo.
      crearBotonVolver("/principal", "perfil-cliente__volver"),
      crear("h1", { clase: "pantalla__titulo", texto: "Mi perfil" }),
      // Acceso rápido en celular, siempre visible sobre el contenido.
      crear("button", {
        clase: "boton-circular perfil__salir-mini",
        attrs: { type: "button", "aria-label": "Cerrar sesión", title: "Cerrar sesión", "data-accion": "cerrar-sesion" },
        on: { click: pedirCerrarSesion },
      }, [icono("salir", { tam: 20 })]),
    ]),
    contenido,
  ]);
  cargarEn(contenido, async () => {
    try {
      const perfil = await api.getMyProfile();
      return { perfil, privados: await api.getMyClientPrivate().catch(() => null) };
    } catch (error) {
      // Sin sesión: un solo llamado a iniciar sesión, en lugar de error + Reintentar + Iniciar sesión.
      if (/** @type {{ code?: string }} */ (error).code === "not_authenticated") return null;
      throw error;
    }
  }, pintar);
  return pantalla;
}
