// 09 · Perfil del taller (CU-02): calificación, servicios, horario, precio "desde", trabajos recientes y Solicitar presupuesto.
import { api as apiSolicitudes } from "../../requests/index.js";
import { estadoDeHoy, urlComoLlegar } from "../../orders/pages/recoger.js";
import { crear, enlace } from "../../../ui/dom.js";
import { cargarEn } from "../../../ui/estados.js";
import { crearFoto } from "../../../ui/foto.js";
import { icono } from "../../../ui/iconos.js";
import { crearEstrellas, crearInsignia, crearPantalla } from "../../../ui/layout.js";
import { formatearMxn } from "../../../lib/money.js";
import { NOMBRE_SERVICIO, obtenerUbicacion } from "../componentes.js";
import { api } from "../index.js";

const DIAS = /** @type {const} */ ([
  ["mon", "Lunes"],
  ["tue", "Martes"],
  ["wed", "Miércoles"],
  ["thu", "Jueves"],
  ["fri", "Viernes"],
  ["sat", "Sábado"],
  ["sun", "Domingo"],
]);

/** Qué incluye cada servicio (mismos textos que las categorías de Inicio). */
const DETALLE_SERVICIO = Object.freeze({ repair: "Suelas, costuras, tacones", cleaning: "Lavado, desinfección, tinte" });

/** Caracteres visibles antes de ofrecer «Ver más» en la descripción del taller. */
const LIMITE_DESCRIPCION = 280;

/**
 * Filas del horario ("Lunes · 09:00–18:00" o "Cerrado").
 * @param {Record<string, { open: string, close: string }[]> | null} horario
 * @returns {{ dia: string, texto: string }[]}
 */
export function filasHorario(horario) {
  return DIAS.map(([clave, dia]) => {
    const rangos = horario?.[clave] ?? [];
    return { dia, texto: rangos.length === 0 ? "Cerrado" : rangos.map((r) => `${r.open}–${r.close}`).join(", ") };
  });
}

/**
 * Índice de hoy en `filasHorario` (lunes = 0).
 * @param {Date} [ahora]
 * @returns {number}
 */
export function indiceDeHoy(ahora = new Date()) {
  return (ahora.getDay() + 6) % 7;
}

// Vive en recoger.js junto a textoHorarioHoy; se reexporta para las pruebas y otros usos.
export { estadoDeHoy };

const CLAVES_POR_DIA = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const NOMBRE_POR_CLAVE = Object.fromEntries(DIAS.map(([clave, dia]) => [clave, dia.toLowerCase()]));

/**
 * Cuándo vuelve a abrir un taller cerrado: "Abre hoy a las 16:00", "Abre mañana a las 09:00" o
 * "Abre el lunes a las 09:00". null si no tiene horario o si está abierto ahora.
 * @param {Record<string, { open: string, close: string }[]> | null} horario
 * @param {Date} [ahora]
 * @returns {string | null}
 */
export function proximaApertura(horario, ahora = new Date()) {
  const hora = `${String(ahora.getHours()).padStart(2, "0")}:${String(ahora.getMinutes()).padStart(2, "0")}`;
  for (let dias = 0; dias < 7; dias += 1) {
    const clave = CLAVES_POR_DIA[(ahora.getDay() + dias) % 7];
    const rangos = horario?.[clave] ?? [];
    if (dias === 0 && rangos.some((r) => r.open <= hora && hora < r.close)) return null;
    const siguiente = rangos.find((r) => dias > 0 || hora < r.open);
    if (siguiente) {
      const cuando = dias === 0 ? "hoy" : dias === 1 ? "mañana" : `el ${NOMBRE_POR_CLAVE[clave]}`;
      return `Abre ${cuando} a las ${siguiente.open}`;
    }
  }
  return null;
}

/**
 * Dirección sin repetir la colonia cuando ya viene en la calle ("Calle 60 #500, Centro" + "Centro").
 * @param {string} direccion
 * @param {string} colonia
 * @returns {string}
 */
export function direccionCompleta(direccion, colonia) {
  const yaIncluye = colonia !== "" && direccion.toLowerCase().includes(colonia.toLowerCase());
  return [direccion, yaIncluye ? "" : colonia, "Mérida"].filter(Boolean).join(", ");
}

/** @param {"repair" | "cleaning"} servicio */
function crearServicio(servicio) {
  return crear("li", { clase: `servicio servicio--${servicio}` }, [
    crear("span", { clase: "servicio__icono", attrs: { "aria-hidden": "true" } }, [icono(servicio === "cleaning" ? "limpieza" : "reparacion", { tam: 20 })]),
    crear("div", { clase: "servicio__texto" }, [
      crear("p", { clase: "servicio__nombre", texto: NOMBRE_SERVICIO[servicio] }),
      crear("p", { clase: "tarjeta__detalle", texto: DETALLE_SERVICIO[servicio] }),
    ]),
  ]);
}

/** @param {any} taller */
function crearPrecio(taller) {
  return crear("div", { clase: "precio-desde" }, [
    crear("div", {}, [crear("p", { clase: "precio-desde__etiqueta", texto: "Precio desde" }), crear("p", { clase: "precio-desde__monto", texto: formatearMxn(taller.price_from) })]),
    crear("p", { clase: "precio-desde__nota", texto: "El precio final viene en el presupuesto. Pagas al recoger." }),
  ]);
}

/** @param {any} taller */
function crearAccionesRapidas(taller) {
  const botones = [];
  if (taller.lat !== null && taller.lng !== null) {
    botones.push(
      crear("a", {
        clase: "accion-rapida",
        attrs: {
          href: urlComoLlegar(taller.lat, taller.lng),
          target: "_blank",
          rel: "noopener noreferrer",
          "aria-label": "Ver en Google",
          title: "Ver en Google",
        },
      }, [icono("mapa", { tam: 20 })]),
    );
  }
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    const compartir = () => navigator.share({ title: taller.name, text: `${taller.name} en MiXanab`, url: location.href }).catch(() => {});
    botones.push(
      crear("button", {
        clase: "accion-rapida",
        attrs: { type: "button", "aria-label": "Compartir", title: "Compartir" },
        on: { click: compartir },
      }, [icono("compartir", { tam: 20 })]),
    );
  }
  return botones.length === 0 ? null : crear("div", { clase: "acciones-rapidas", attrs: { "aria-label": "Acciones del taller" } }, botones);
}

/** @param {any} taller */
function crearHorario(taller) {
  const hoy = indiceDeHoy();
  const filas = filasHorario(taller.hours);
  return crear("details", { clase: "seccion perfil-taller__horario" }, [
    crear("summary", {}, [
      crear("span", { clase: "seccion__titulo", texto: "Horario" }),
      crear("span", { clase: "perfil-taller__hoy", texto: `Hoy · ${filas[hoy].texto}` }),
      icono("adelante", { tam: 18, clase: "perfil-taller__chevron" }),
    ]),
    crear(
      "dl",
      { clase: "horario" },
      filas.flatMap(({ dia, texto }, i) => {
        const clase = i === hoy ? "horario__hoy" : "";
        return [crear("dt", { clase, texto: i === hoy ? `${dia} (hoy)` : dia }), crear("dd", { clase, texto })];
      }),
    ),
  ]);
}

/**
 * Sección «Acerca del taller» con la descripción que ya trae el perfil. Se renderiza como texto,
 * respeta saltos de línea y solo ofrece «Ver más/Ver menos» cuando pasa del extracto.
 * @param {any} taller
 */
export function crearDescripcion(taller) {
  const texto = typeof taller?.description === "string" ? taller.description.trim() : "";
  if (texto === "") return null;

  const extensa = texto.length > LIMITE_DESCRIPCION;
  const extracto = () => `${texto.slice(0, LIMITE_DESCRIPCION).trimEnd()}…`;
  const parrafo = crear("p", { clase: "perfil-taller__descripcion", texto: extensa ? extracto() : texto });
  const boton = extensa
    ? crear(
        "button",
        {
          clase: "boton-texto perfil-taller__descripcion-toggle",
          attrs: { type: "button", "aria-expanded": "false" },
          texto: "Ver más",
          on: {
            click: () => {
              const expandido = boton.getAttribute("aria-expanded") === "true";
              parrafo.textContent = expandido ? extracto() : texto;
              boton.textContent = expandido ? "Ver más" : "Ver menos";
              boton.setAttribute("aria-expanded", String(!expandido));
            },
          },
        },
      )
    : null;

  return crear("section", { clase: "seccion perfil-taller__seccion perfil-taller__acerca" }, [
    crear("h2", { clase: "seccion__titulo", texto: "Acerca del taller" }),
    parrafo,
    boton,
  ]);
}

/** @param {any} taller */
function pintarPerfil(taller) {
  const portada = taller.photos.find((/** @type {any} */ f) => f.kind === "profile");
  const trabajos = taller.photos.filter((/** @type {any} */ f) => f.kind === "work");
  const resenas = taller.rating_count === 1 ? "1 reseña" : `${taller.rating_count} reseñas`;
  const distancia = taller.distance_km === null ? "" : ` · ${taller.distance_km.toFixed(1)} km`;
  const estado = estadoDeHoy(taller);
  const abre = taller.is_open ? null : proximaApertura(taller.hours);
  const descripcion = crearDescripcion(taller);

  const accionesRapidas = crearAccionesRapidas(taller);
  const acciones = crear("div", { clase: "acciones perfil-taller__acciones" }, [
    enlace(`/solicitar/${taller.id}`, { clase: "boton boton--bloque" }, [crear("span", { texto: "Solicitar presupuesto" })]),
  ]);
  // Columna derecha en escritorio; en móvil sigue siendo un bloque más de la hoja.
  const lateral = crear("div", { clase: "seccion perfil-taller__lateral" }, [crearPrecio(taller), crearHorario(taller), acciones]);
  // Si ya hay una solicitud viva con este taller, el botón de chat lleva a esa conversación.
  apiSolicitudes
    .listMyRequests()
    .then((solicitudes) => {
      const viva = solicitudes.find((s) => s.workshop_id === taller.id && ["open", "quoted", "accepted"].includes(s.status));
      if (viva) acciones.prepend(enlace(`/chat/${viva.id}`, { clase: "boton boton--secundario boton--icono", attrs: { "aria-label": "Abrir el chat con el taller" } }, [icono("chat")]));
    })
    .catch(() => {});

  return [
    crear("div", { clase: "perfil-taller__portada" }, [
      crearFoto(portada?.url, `Foto de ${taller.name}`, "perfil-taller__foto", taller.name),
      accionesRapidas,
    ]),
    crear("article", { clase: `perfil-taller__hoja${descripcion ? " perfil-taller__hoja--con-descripcion" : ""}` }, [
      crear("header", { clase: "perfil-taller__encabezado" }, [
        crear("h1", { clase: "perfil-taller__nombre", texto: taller.name }),
        crear("p", { clase: "tarjeta__detalle linea-calificacion" }, [
          crearEstrellas(taller.rating_avg),
          crear("span", { texto: taller.rating_avg === null ? `Nuevo${distancia}` : `${taller.rating_avg.toFixed(1)} (${resenas})${distancia}` }),
        ]),
        crear("p", { clase: "tarjeta__detalle linea-icono" }, [icono("mapa", { tam: 14 }), crear("span", { texto: direccionCompleta(taller.address, taller.colonia) })]),
        crear("div", { clase: "perfil-taller__estado" }, [
          crearInsignia(estado.texto, estado.tono),
          // Si está cerrado, cuándo vuelve a abrir (salvo que la etiqueta ya lo diga: "Abre a las 16:00").
          abre && !estado.texto.startsWith("Abre") ? crear("span", { clase: "perfil-taller__abre", texto: abre }) : null,
        ]),
      ]),
      descripcion,
      crear("section", { clase: "seccion perfil-taller__seccion perfil-taller__servicios" }, [
        crear("h2", { clase: "seccion__titulo", texto: "Servicios" }),
        crear("ul", { clase: "lista servicios" }, taller.services.map(crearServicio)),
      ]),
      lateral,
      crear("section", { clase: "seccion perfil-taller__seccion perfil-taller__trabajos" }, [
        crear("div", { clase: "seccion__encabezado" }, [
          crear("h2", { clase: "seccion__titulo", texto: "Trabajos recientes" }),
          trabajos.length > 0 ? crear("span", { clase: "tarjeta__detalle", texto: trabajos.length === 1 ? "1 foto" : `${trabajos.length} fotos` }) : null,
        ]),
        trabajos.length === 0
          ? crear("p", { clase: "texto-secundario", texto: "Este taller aún no sube fotos de sus trabajos." })
          : crear(
              "div",
              { clase: "carrusel", attrs: { role: "list", "aria-label": `Trabajos de ${taller.name}` } },
              trabajos.slice(0, 10).map((/** @type {any} */ f, /** @type {number} */ i) =>
                crear("div", { clase: "carrusel__item", attrs: { role: "listitem" } }, [crearFoto(f.url, `Trabajo ${i + 1} de ${taller.name}`)]),
              ),
            ),
      ]),
    ]),
  ];
}

/** @param {import("../../../router.js").Contexto} contexto */
export async function renderPerfilTaller({ params }) {
  const contenido = crear("div", { clase: "perfil-taller__contenido" });
  const pantalla = crearPantalla({ rol: "client", activa: "mapa", volver: "/mapa", clase: "perfil-taller" }, [contenido]);
  cargarEn(
    contenido,
    async () => api.getWorkshopProfile(params.id, (await obtenerUbicacion()) ?? undefined),
    pintarPerfil,
    { not_found: "Este taller ya no está disponible.", invalid_input: "Este taller ya no está disponible." },
  );
  return pantalla;
}
