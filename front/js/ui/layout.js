// Estructura común de las pantallas: barra superior (volver + título), cuerpo y navegación inferior por rol.
import { crear, enlace, volverConHistorial } from "./dom.js";
import { icono } from "./iconos.js";

/** @typedef {"client" | "craftsman" | "admin"} RolNavegacion */

/**
 * Navegación inferior según docs/diseno.md (nuevo front): 4 pestañas por rol. El Perfil del cliente y
 * Mi taller del artesano no son pestaña: se abren desde el avatar de la barra superior (ver PERFIL).
 */
export const NAVEGACION = Object.freeze({
  client: [
    { id: "principal", ruta: "/principal", texto: "Inicio", icono: "inicio" },
    { id: "mapa", ruta: "/mapa", texto: "Buscar", icono: "buscar" },
    { id: "pedidos", ruta: "/pedidos", texto: "Pedidos", icono: "pedidos" },
    { id: "chats", ruta: "/chats", texto: "Chats", icono: "chat" },
  ],
  craftsman: [
    { id: "tablero", ruta: "/artesano/tablero", texto: "Tablero", icono: "tablero" },
    { id: "solicitudes", ruta: "/artesano/solicitudes", texto: "Solicitudes", icono: "solicitudes" },
    { id: "chats", ruta: "/artesano/chats", texto: "Chats", icono: "chat" },
    { id: "historial", ruta: "/artesano/historial", texto: "Historial", icono: "reloj" },
  ],
  // Panel de administración (CU-08): no viene en el Figma; sigue el mismo patrón de 4 pestañas.
  admin: [
    { id: "panel", ruta: "/admin", texto: "Panel", icono: "tablero" },
    { id: "usuarios", ruta: "/admin/usuarios", texto: "Usuarios", icono: "perfil" },
    { id: "talleres", ruta: "/admin/talleres", texto: "Talleres", icono: "reparacion" },
    { id: "resenas", ruta: "/admin/resenas", texto: "Reseñas", icono: "estrella" },
  ],
});

/** Destino del avatar de la barra superior por rol. */
export const PERFIL = Object.freeze({
  client: { ruta: "/perfil", texto: "Mi perfil" },
  craftsman: { ruta: "/artesano/perfil", texto: "Mi taller" },
});

/**
 * Avatar redondo que abre el Perfil (cliente) o Mi taller (artesano). Lleva `data-pestana="perfil"` para que
 * los avisos de reseñas y del taller pinten ahí su contador (features/requests/insignias.js).
 * @param {"client" | "craftsman"} rol
 * @returns {HTMLElement}
 */
export function crearAvatarPerfil(rol) {
  const destino = PERFIL[rol];
  return enlace(destino.ruta, { clase: "avatar barra__perfil", attrs: { "aria-label": destino.texto, title: destino.texto, "data-pestana": "perfil" } }, [icono("perfil", { tam: 20 })]);
}

/**
 * Enlace «Editar perfil» compartido por el perfil del cliente y Mi taller. El parámetro `desde`
 * solo cambia la pantalla a la que vuelve el formulario; la apariencia es idéntica en ambos.
 * @param {"perfil" | "taller"} origen
 * @returns {HTMLAnchorElement}
 */
export function crearEnlaceEditarPerfil(origen) {
  return enlace(`/acceso/perfil?desde=${origen}`, { clase: "btn-edit-profile" }, [icono("lapiz", { tam: 18 }), crear("span", { texto: "Editar perfil" })]);
}

/**
 * Botón «Cerrar sesión» compartido por el perfil del cliente y Mi taller. Se coloca al final,
 * después del selector de tema, dentro de `.acciones-perfil` en ambas vistas.
 * @param {EventListener} alHacerClic
 * @returns {HTMLButtonElement}
 */
export function crearBotonCerrarSesion(alHacerClic) {
  return /** @type {HTMLButtonElement} */ (
    crear("button", { clase: "btn-logout", attrs: { type: "button" }, on: { click: alHacerClic } }, [crear("span", { texto: "Cerrar sesión" })])
  );
}

/**
 * Botón circular «Volver» compartido por las pantallas de detalle y los perfiles. Usa el historial cuando
 * existe y, si no, sigue el `href` de respaldo. La clase de contexto permite colocarlo en cada pantalla
 * sin repetir marcado ni estilo.
 * @param {string} [ruta] Destino de respaldo (`/principal` para el cliente, `/artesano/tablero` para el artesano).
 * @param {string} [claseContexto] Clase extra, p. ej. `perfil-cliente__volver`.
 * @returns {HTMLAnchorElement}
 */
export function crearBotonVolver(ruta = "/principal", claseContexto = "") {
  const clase = ["barra__volver", claseContexto].filter(Boolean).join(" ");
  return enlace(ruta, { clase, attrs: { "aria-label": "Volver", title: "Volver" }, on: { click: volverConHistorial } }, [icono("atras", { tam: 22 })]);
}

/**
 * Logotipo de solo texto: "Mi" en color de marca y "Xanab" en color de texto. La usan acceso/portada y la barra
 * lateral; cambiar el nombre o sus colores aquí los cambia a todos. Sin ícono, sin cuadro y sin fondo sólido.
 * @param {"acceso" | "nav-inferior"} [contexto]
 * @param {boolean} [decorativa] La barra lateral es decorativa: no se anuncia a lectores de pantalla.
 * @returns {HTMLElement}
 */
export function crearMarca(contexto = "acceso", decorativa = false) {
  const prefijo = `${contexto}__`;
  return crear("div", { clase: `marca ${prefijo}marca`, attrs: { "aria-hidden": decorativa ? "true" : null } }, [
    crear("span", { clase: `marca__nombre ${prefijo}nombre` }, [
      crear("span", { clase: `marca__nombre-mi ${prefijo}nombre-mi`, texto: "Mi" }),
      crear("span", { clase: `marca__nombre-xanab ${prefijo}nombre-xanab`, texto: "Xanab" }),
    ]),
  ]);
}

/**
 * @param {RolNavegacion} rol
 * @param {string | undefined} activa
 * @returns {HTMLElement}
 */
export function crearNavegacion(rol, activa) {
  const elementos = NAVEGACION[rol].map((item) =>
    crear("li", {}, [
      enlace(item.ruta, { clase: "nav-inferior__enlace", attrs: { "aria-current": item.id === activa ? "page" : null, "data-pestana": item.id } }, [
        icono(item.icono, { tam: 22 }),
        crear("span", { texto: item.texto }),
      ]),
    ]),
  );
  // Misma marca que acceso/portada; en el celular se oculta con CSS (layout.css).
  const marca = crearMarca("nav-inferior", true);
  const lista = crear("ul", {}, elementos);
  lista.style.setProperty("--nav-elementos", String(elementos.length));
  // Escritorio: el Perfil (cliente) o Mi taller (artesano) va abajo de la barra lateral; en el celular está oculto
  // porque se abre desde el avatar de la barra superior.
  const perfil =
    rol === "client" || rol === "craftsman"
      ? enlace(PERFIL[rol].ruta, { clase: "nav-inferior__perfil", attrs: { "data-pestana": "perfil", "aria-current": activa === "perfil" ? "page" : null } }, [
          crear("span", { clase: "avatar avatar--chico", attrs: { "aria-hidden": "true" } }, [icono("perfil", { tam: 16 })]),
          crear("span", { texto: PERFIL[rol].texto }),
        ])
      : null;
  return crear("nav", { clase: "nav-inferior", attrs: { "aria-label": "Navegación principal" } }, [marca, lista, perfil]);
}

/**
 * @typedef {object} OpcionesPantalla
 * @property {RolNavegacion} [rol] Muestra la navegación inferior de ese rol.
 * @property {string} [activa] Id de la pestaña activa.
 * @property {string} [titulo] Título de la barra superior (h1).
 * @property {string} [volver] Ruta del botón Volver.
 * @property {Node | null} [accion] Botón a la derecha de la barra.
 * @property {string} [clase] Clase extra de la pantalla (para su hoja CSS).
 * @property {boolean} [oscura] Variante oscura (Verificar entrega).
 * @property {boolean} [perfil] Pantalla raíz de una pestaña: título grande y avatar del perfil a la derecha.
 */

/**
 * @param {OpcionesPantalla} opciones
 * @param {Array<Node | null | undefined | false>} contenido
 * @returns {HTMLElement}
 */
export function crearPantalla(opciones, contenido) {
  const conPerfil = opciones.perfil === true && (opciones.rol === "client" || opciones.rol === "craftsman");
  const barra =
    opciones.titulo !== undefined || opciones.volver !== undefined || conPerfil
      ? crear("header", { clase: conPerfil ? "barra barra--raiz" : "barra" }, [
          opciones.volver !== undefined ? crearBotonVolver(opciones.volver ?? "/principal") : null,
          crear("h1", { clase: "barra__titulo", texto: opciones.titulo ?? "" }),
          opciones.accion ?? null,
          conPerfil ? crearAvatarPerfil(/** @type {"client" | "craftsman"} */ (opciones.rol)) : null,
        ])
      : null;
  const clases = ["pantalla", opciones.clase, opciones.rol ? "pantalla--con-nav" : "", opciones.oscura ? "pantalla--oscura" : ""];
  return crear("div", { clase: clases.filter(Boolean).join(" ") }, [
    barra,
    crear("div", { clase: "pantalla__cuerpo" }, contenido),
    opciones.rol ? crearNavegacion(opciones.rol, opciones.activa) : null,
  ]);
}

/**
 * Botón redondo de chat en la barra superior de una pantalla ya creada (acceso rápido al chat).
 * @param {HTMLElement} pantalla
 * @param {string} ruta ruta del chat
 * @param {string} etiqueta texto para lector de pantalla ("Escribir al taller")
 */
export function agregarChatEnBarra(pantalla, ruta, etiqueta) {
  const barra = pantalla.querySelector(".barra");
  if (!barra || barra.querySelector(".barra__chat")) return;
  barra.append(enlace(ruta, { clase: "boton-circular barra__chat", attrs: { "aria-label": etiqueta, title: etiqueta } }, [icono("chat")]));
}

/**
 * Botón de acción con ícono opcional.
 * @param {string} texto
 * @param {{ variante?: "principal" | "secundario" | "cenote" | "miel", icono?: string, tipo?: "button" | "submit", alHacerClic?: EventListener, bloque?: boolean }} [opciones]
 * @returns {HTMLButtonElement}
 */
export function crearBoton(texto, opciones = {}) {
  const variante = opciones.variante ?? "principal";
  const clases = ["boton", variante === "principal" ? "" : `boton--${variante}`, opciones.bloque === false ? "" : "boton--bloque"];
  return /** @type {HTMLButtonElement} */ (
    crear(
      "button",
      {
        clase: clases.filter(Boolean).join(" "),
        attrs: { type: opciones.tipo ?? "button" },
        on: opciones.alHacerClic ? { click: opciones.alHacerClic } : {},
      },
      [opciones.icono ? icono(opciones.icono, { tam: 18 }) : null, crear("span", { texto })],
    )
  );
}

/**
 * Etiqueta de estado ("Nueva", "En proceso").
 * @param {string} texto
 * @param {"miel" | "cenote" | "exito" | "cuero" | "error" | "neutra"} [tono]
 * @returns {HTMLElement}
 */
export function crearInsignia(texto, tono = "neutra") {
  return crear("span", { clase: `insignia insignia--${tono}`, texto });
}

/**
 * Barra de progreso accesible (0 a 1).
 * @param {number} valor
 * @param {string} etiqueta
 * @returns {HTMLElement}
 */
export function crearProgreso(valor, etiqueta) {
  const porcentaje = Math.round(Math.max(0, Math.min(1, valor)) * 100);
  const relleno = crear("div", { clase: "progreso__relleno" });
  relleno.style.width = `${porcentaje}%`;
  return crear(
    "div",
    { clase: "progreso", attrs: { role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": porcentaje, "aria-label": etiqueta } },
    [relleno],
  );
}

/**
 * Estrellas de calificación (solo lectura).
 * @param {number | null} calificacion
 * @returns {HTMLElement}
 */
export function crearEstrellas(calificacion) {
  const valor = calificacion ?? 0;
  const estrellas = [1, 2, 3, 4, 5].map((n) => icono("estrella", { tam: 14, relleno: n <= Math.round(valor), clase: n <= Math.round(valor) ? "estrella--llena" : "estrella--vacia" }));
  return crear("span", { clase: "estrellas", attrs: { role: "img", "aria-label": calificacion === null ? "Sin calificaciones" : `${valor} de 5 estrellas` } }, estrellas);
}

/** Palabras de enlace que no cuentan para las iniciales ("Limpieza de Tenis" → "LT"). */
const CONECTORES = new Set(["de", "del", "la", "las", "los", "el", "y"]);

/**
 * Iniciales para avatares ("José Cámara" → "JC").
 * @param {string | null | undefined} nombre
 * @returns {string}
 */
export function iniciales(nombre) {
  const partes = String(nombre ?? "").trim().split(/\s+/).filter(Boolean);
  const utiles = partes.filter((p) => !CONECTORES.has(p.toLowerCase()));
  return (utiles.length > 0 ? utiles : partes).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "?";
}
