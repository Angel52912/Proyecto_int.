// 23 · Perfil y reputación (Artesano): calificación, distribución de estrellas, pedidos entregados, % a tiempo y reseñas.
// Las cifras y las reseñas vienen del servidor (`getMyWorkshopStats` y `listMyWorkshopReviews`); las reseñas son anónimas.
import { cerrarSesion } from "../../auth/flujo.js";
import { formatearFecha } from "../../../lib/fechas.js";
import { crear, enlace } from "../../../ui/dom.js";
import { cargarEn, crearVacio } from "../../../ui/estados.js";
import { confirmar } from "../../../ui/confirmar.js";
import { crearFoto } from "../../../ui/foto.js";
import { icono } from "../../../ui/iconos.js";
import { crearBotonVolver, crearEnlaceEditarPerfil, crearEstrellas, crearInsignia, crearPantalla } from "../../../ui/layout.js";
import { crearSelectorTema } from "../../../ui/tema.js";
import { api } from "../index.js";

/** Reseñas que se piden al servidor para la distribución de estrellas y la lista. */
const RESENAS_POR_PAGINA = 100;
/** Reseñas visibles al abrir la pantalla; "Ver más" muestra las siguientes. */
const RESENAS_VISIBLES = 10;

/** Pide confirmación y solo entonces cierra la sesión existente. */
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
 * Grupo de ajustes con el mismo estilo del perfil del cliente.
 * @param {string} id
 * @param {string} titulo
 * @param {Node | Node[]} contenido
 */
function crearGrupo(id, titulo, contenido) {
  const hijos = Array.isArray(contenido) ? contenido : [contenido];
  return crear("section", { clase: "perfil-seccion", attrs: { "aria-labelledby": id } }, [
    crear("h2", { clase: "perfil-seccion__titulo", texto: titulo, attrs: { id } }),
    ...hijos,
  ]);
}

/**
 * Cuántas reseñas hay de cada número de estrellas.
 * @param {{ rating: number }[]} resenas
 * @returns {Record<1|2|3|4|5, number>}
 */
export function distribucionDeResenas(resenas) {
  /** @type {Record<1|2|3|4|5, number>} */
  const distribucion = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of resenas) {
    if (r.rating >= 1 && r.rating <= 5) distribucion[/** @type {1|2|3|4|5} */ (r.rating)] += 1;
  }
  return distribucion;
}

/**
 * Porcentaje a tiempo para mostrar ("92.5%", "100%" o "–" si aún no hay entregados).
 * @param {number | null} porcentaje
 * @returns {string}
 */
export function textoATiempo(porcentaje) {
  if (porcentaje === null || !Number.isFinite(porcentaje)) return "–";
  return `${Number.isInteger(porcentaje) ? porcentaje : porcentaje.toFixed(1)}%`;
}

/**
 * Dato compacto del rendimiento (valor arriba, etiqueta abajo).
 * @param {string} etiqueta
 * @param {string} valor
 * @param {string} [clase]
 */
const crearCifra = (etiqueta, valor, clase = "") =>
  crear("div", { clase: "mi-taller__cifra" }, [
    crear("p", { clase: `estadistica ${clase}`.trim(), texto: valor }),
    crear("p", { clase: "mi-taller__cifra-etiqueta", texto: etiqueta }),
  ]);

/** @param {{ id: string, rating: number, tags: string[], comment: string | null, created_at: string }} resena */
const crearResena = (resena) =>
  crear("li", { clase: "tarjeta" }, [
    crear("div", { clase: "fila-entre" }, [crearEstrellas(resena.rating), crear("span", { clase: "texto-secundario", texto: formatearFecha(resena.created_at) })]),
    resena.comment ? crear("p", { clase: "tarjeta__detalle", texto: resena.comment }) : null,
    resena.tags.length > 0 ? crear("div", { clase: "chips chips--envolver-izq" }, resena.tags.map((t) => crearInsignia(t, "cuero"))) : null,
  ]);

/**
 * Lista de reseñas con "Ver más" para mostrar las siguientes.
 * @param {any[]} items
 */
function crearListaResenas(items) {
  if (items.length === 0) return crear("p", { clase: "texto-secundario", texto: "Aún no tienes reseñas." });
  const lista = crear("ul", { clase: "lista" }, items.slice(0, RESENAS_VISIBLES).map(crearResena));
  if (items.length <= RESENAS_VISIBLES) return lista;
  const verMas = crear("button", {
    clase: "boton-texto",
    texto: "Ver más reseñas",
    attrs: { type: "button" },
    on: {
      click: () => {
        lista.append(...items.slice(RESENAS_VISIBLES).map(crearResena));
        verMas.remove();
      },
    },
  });
  return crear("div", {}, [lista, verMas]);
}

/** @param {{ taller: any | null, stats: any | null, resenas: { total: number, items: any[] } }} datos */
function pintar({ taller, stats, resenas }) {
  if (taller === null || stats === null) {
    return crearVacio("Publícalo con fotos, servicios y horario para aparecer en el mapa y recibir solicitudes.", enlace("/artesano/taller", { clase: "boton", texto: "Configurar mi taller" }), { icono: "reparacion", titulo: "Configura tu taller" });
  }
  const distribucion = distribucionDeResenas(resenas.items);
  const promedio = stats.rating_avg;
  const total = stats.rating_count;
  const maximo = Math.max(1, ...Object.values(distribucion));
  const estado = stats.suspended
    ? crearInsignia("Suspendido", "error")
    : stats.published
      ? crearInsignia("Visible en el mapa", "exito")
      : crearInsignia("Borrador: no visible", "neutra");

  const resumenRendimiento =
    total === 0
      ? crear("div", { clase: "mi-taller__rendimiento-resumen" }, [
          crear("span", { clase: "reputacion__icono", attrs: { "aria-hidden": "true" } }, [icono("estrella", { tam: 20 })]),
          crear("div", {}, [
            crear("p", { clase: "reputacion__titulo", texto: "Aún no tienes reseñas" }),
            crear("p", { clase: "mi-taller__rendimiento-nota", texto: "Aparecen cuando un cliente califica un pedido entregado." }),
          ]),
        ])
      : crear("div", { clase: "mi-taller__rendimiento-resumen" }, [
          crear("div", { clase: "reputacion__promedio" }, [
            crear("strong", { texto: promedio === null ? "–" : promedio.toFixed(1) }),
            crearEstrellas(promedio),
            crear("span", { clase: "texto-secundario", texto: total === 1 ? "1 reseña" : `${total} reseñas` }),
          ]),
          crear(
            "ul",
            { clase: "reputacion__barras", attrs: { "aria-label": "Reseñas por estrellas" } },
            [5, 4, 3, 2, 1].map((n) => {
              const barra = crear("span", { clase: "reputacion__relleno" });
              barra.style.width = `${(distribucion[/** @type {1|2|3|4|5} */ (n)] / maximo) * 100}%`;
              return crear("li", { attrs: { "aria-label": `${n} estrellas: ${distribucion[/** @type {1|2|3|4|5} */ (n)]}` } }, [crear("span", { texto: String(n), attrs: { "aria-hidden": "true" } }), crear("span", { clase: "reputacion__barra" }, [barra])]);
            }),
          ),
        ]);

  return [
    crear("div", { clase: "tarjeta tarjeta--enlace mi-taller__perfil" }, [
      crear("div", { clase: "mi-taller__cabecera" }, [
        crearFoto(taller.photos?.find((/** @type {any} */ f) => f.kind === "profile")?.url, taller.name ? `Foto de ${taller.name}` : "Foto del taller", "mi-taller__foto", taller.name ?? undefined),
        crear("div", { clase: "tarjeta__cuerpo" }, [
          crear("h2", { clase: "tarjeta__titulo mi-taller__nombre", texto: taller.name ?? "Mi taller" }),
          crear("p", { clase: "tarjeta__detalle mi-taller__ubicacion" }, [icono("mapa", { tam: 14 }), crear("span", { texto: taller.colonia ? `${taller.colonia}, Mérida` : "Sin dirección" })]),
          estado,
          crearEnlaceEditarPerfil("taller"),
          enlace("/artesano/taller", { clase: "btn-edit-profile", texto: "Editar datos del taller" }),
        ]),
      ]),
      // Descripción opcional del taller; si está vacía, una invitación discreta a escribirla.
      taller.description
        ? crear("p", { clase: "mi-taller__descripcion", texto: taller.description })
        : enlace("/artesano/taller", { clase: "mi-taller__sin-descripcion", texto: "Agrega una breve descripción de tu taller" }),
    ]),
    crear("section", { clase: "tarjeta mi-taller__rendimiento", attrs: { "aria-labelledby": "mi-taller-rendimiento-titulo" } }, [
      crear("h2", { clase: "mi-taller__rendimiento-titulo", texto: "Rendimiento", attrs: { id: "mi-taller-rendimiento-titulo" } }),
      resumenRendimiento,
      resenas.items.length === 0
        ? null
        : crear("div", { clase: "mi-taller__resenas" }, [
            crear("h3", { clase: "mi-taller__resenas-titulo", texto: "Reseñas recientes" }),
            crearListaResenas(resenas.items),
          ]),
      crear("div", { clase: "mi-taller__cifras", attrs: { "aria-label": "Indicadores del taller" } }, [
        crearCifra("Pedidos entregados", String(stats.orders.delivered)),
        crearCifra("A tiempo", textoATiempo(stats.orders.on_time_pct), "estadistica--exito"),
        crearCifra("En proceso", String(stats.orders.in_progress)),
        crearCifra("Listos para entregar", String(stats.orders.ready)),
      ]),
    ]),
  ];
}

/** @returns {Promise<Node>} */
export async function renderMiTaller() {
  const contenido = crear("div", { clase: "mi-taller__contenido" });
  const salirFila = crear("button", {
    clase: "perfil-opcion perfil__fila-salir",
    attrs: { type: "button", "data-accion": "cerrar-sesion" },
    on: { click: pedirCerrarSesion },
  });
  salirFila.append(
    crear("span", { clase: "perfil-dato__icono", attrs: { "aria-hidden": "true" } }, [icono("salir", { tam: 18 })]),
    crear("span", { clase: "perfil-opcion__texto", texto: "Cerrar sesión" }),
  );

  const ajustes = crear("div", { clase: "mi-taller__ajustes" }, [
    crearGrupo("mi-taller-ajustes", "Ajustes", [
      crear("ul", { clase: "perfil-lista" }, [
        crear("li", { clase: "perfil-fila-tema" }, [crearSelectorTema()]),
        crear("li", {}, [salirFila]),
      ]),
    ]),
  ]);

  const pantalla = crearPantalla({ rol: "craftsman", activa: "perfil", clase: "mi-taller" }, [
    crear("div", { clase: "mi-taller__titulo-fila" }, [
      // Mismo círculo y handler que el perfil del cliente; si no hay historial, vuelve al tablero.
      crearBotonVolver("/artesano/tablero", "mi-taller__volver"),
      crear("h1", { clase: "pantalla__titulo", texto: "Mi taller" }),
      crear("button", {
        clase: "boton-circular perfil__salir-mini",
        attrs: { type: "button", "aria-label": "Cerrar sesión", title: "Cerrar sesión", "data-accion": "cerrar-sesion" },
        on: { click: pedirCerrarSesion },
      }, [icono("salir", { tam: 20 })]),
    ]),
    contenido,
    ajustes,
    crear("footer", { clase: "perfil__pie", texto: "MiXanab · Mérida, Yuc." }),
  ]);
  cargarEn(contenido, async () => {
    const taller = await api.getMyWorkshop();
    if (taller === null) return { taller, stats: null, resenas: { total: 0, items: [] } };
    const [stats, resenas] = await Promise.all([api.getMyWorkshopStats(), api.listMyWorkshopReviews({ limit: RESENAS_POR_PAGINA })]);
    return { taller, stats, resenas };
  }, pintar);
  return pantalla;
}
