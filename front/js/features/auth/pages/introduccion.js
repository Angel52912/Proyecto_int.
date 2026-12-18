// Introducción pública (landing) para talleres: explica el problema, lo que ofrece MiXanab,
// un testimonio y los tres pasos. Solo enlaza a la pantalla de acceso existente; no tiene formularios.
import { USAR_API_SIMULADA } from "../../../../../apis/config.js";
import { alSalir } from "../../../ui/ciclo.js";
import { ocultarCarga } from "../../../ui/carga.js";
import { crearCostura } from "../../../ui/costura.js";
import { crear, enlace, ir } from "../../../ui/dom.js";
import { icono } from "../../../ui/iconos.js";
import { crearMarca, crearPantalla } from "../../../ui/layout.js";
import { NOMBRE_FASE } from "../../orders/fases.js";
import { destinoPorPerfil, obtenerPerfilActual } from "../guardia.js";

// Todos los accesos entran al primer paso del flujo: la bienvenida de acceso, que ramifica a entrar o crear cuenta.
const RUTA_ACCESO = "/acceso";
const RUTA_CREAR = "/acceso/crear";

const FASES = Object.freeze([1, 2, 3, 4].map((numero) => ({ numero, nombre: NOMBRE_FASE[numero] })));

const ESTADISTICAS = Object.freeze([
  {
    cifra: "80 %",
    texto: "de los jóvenes busca primero en internet cuando algo se les rompe.",
  },
  {
    cifra: "70 %",
    texto: "se rinde y compra nuevo si no encuentra un taller cerca.",
  },
  {
    cifra: "92 %",
    texto: "prefiere reparar antes que tirar. La demanda ya existe.",
  },
  {
    cifra: "45 %",
    texto: "es lo que han caído hasta los ingresos netos de talleres tradicionales en la última década.",
  },
]);

const PASOS = Object.freeze([
  {
    numero: 1,
    titulo: "Crea tu cuenta",
    detalle: 'Elige "Soy artesano" y verifica tu correo.',
  },
  {
    numero: 2,
    titulo: "Arma tu taller",
    detalle: "Nombre, fotos, horario y precio desde.",
  },
  {
    numero: 3,
    titulo: "Recibe y entrega",
    detalle: "Atiende solicitudes por fases. El cliente paga al recoger.",
  },
]);

/**
 * Anima la tarjeta del pedido (1 → 4 → 1). Es decorativa: no anuncia ni atrapa el foco.
 * Con `prefers-reduced-motion` (o sin `matchMedia`, como en las pruebas) se queda quieta en la Fase 2.
 * @param {{ insignia: HTMLElement, segmentos: HTMLElement[], fases: HTMLElement[] }} piezas
 */
function animarTarjetaPedido({ insignia, segmentos, fases }) {
  /** @param {number} fase */
  const pintar = (fase) => {
    insignia.textContent = `Fase ${fase} de 4`;
    insignia.classList.remove("intro-tarjeta__insignia--cambio");
    // Reinicia la animación para que el cambio también se vea en la siguiente vuelta.
    void insignia.offsetWidth;
    insignia.classList.add("intro-tarjeta__insignia--cambio");
    segmentos.forEach((segmento, indice) => segmento.classList.toggle("on", indice < fase));
    fases.forEach((elemento, indice) => {
      const numero = indice + 1;
      elemento.classList.toggle("actual", numero === fase);
      elemento.classList.toggle("hecha", numero < fase);
    });
  };

  const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  if (media === undefined || media.matches) {
    pintar(2);
    return;
  }

  let fase = 1;
  /** @type {ReturnType<typeof setInterval> | null} */
  let reloj = null;
  const arrancar = () => {
    if (reloj !== null || document.hidden) return;
    reloj = setInterval(() => {
      fase = (fase % 4) + 1;
      pintar(fase);
    }, 3000);
  };
  const parar = () => {
    if (reloj === null) return;
    clearInterval(reloj);
    reloj = null;
  };
  const alCambiarVisibilidad = () => (document.hidden ? parar() : arrancar());

  pintar(fase);
  document.addEventListener("visibilitychange", alCambiarVisibilidad);
  arrancar();
  alSalir(() => {
    parar();
    document.removeEventListener("visibilitychange", alCambiarVisibilidad);
  });
}

/** Icono de check que sustituye al número cuando una fase ya se completó. */
function crearCheck() {
  const contenedor = crear("span", { clase: "intro-tarjeta__check" });
  contenedor.append(icono("check", { tam: 12 }));
  return contenedor;
}

/** Tarjeta tipo talón con el pedido de ejemplo y su animación de fases. */
function crearTarjetaPedido() {
  const insignia = crear("span", { clase: "intro-tarjeta__insignia", texto: "Fase 2 de 4" });
  const segmentos = [1, 2, 3, 4].map(() => crear("i"));
  const fases = FASES.map(({ numero, nombre }) =>
    crear("li", { clase: "intro-tarjeta__fase", attrs: { "data-fase": numero } }, [
      crear("span", { clase: "intro-tarjeta__marca" }, [crear("span", { clase: "intro-tarjeta__num", texto: numero }), crearCheck()]),
      crear("span", { clase: "intro-tarjeta__nombre", texto: nombre }),
    ]),
  );

  const tarjeta = crear("div", { clase: "intro-tarjeta", attrs: { "aria-hidden": "true" } }, [
    crear("span", { clase: "intro-tarjeta__ojal" }),
    crear("p", { clase: "intro-tarjeta__etiqueta", texto: "PEDIDO #6914" }),
    crear("div", { clase: "intro-tarjeta__cabecera" }, [crear("h2", { clase: "intro-tarjeta__titulo", texto: "Botas de cuero" }), insignia]),
    crear("div", { clase: "intro-tarjeta__segmentos" }, segmentos),
    crear("ol", { clase: "intro-tarjeta__fases" }, fases),
    crear("p", { clase: "intro-tarjeta__pie", texto: "El taller sube una foto en cada cambio de fase." }),
  ]);

  animarTarjetaPedido({ insignia, segmentos, fases });
  return tarjeta;
}

/** Barra superior fija: marca, anclas de sección y accesos. */
function crearBarra() {
  return crear("header", { clase: "intro__barra" }, [
    crear("div", { clase: "intro__barra-interior" }, [
      crear("div", { clase: "intro__marca" }, [crearMarca()]),
      crear("nav", { clase: "intro__anclas", attrs: { "aria-label": "Secciones de la página" } }, [
        crear("a", { clase: "intro__ancla", attrs: { href: "#para-talleres" }, texto: "Para talleres" }),
        crear("a", { clase: "intro__ancla", attrs: { href: "#para-clientes" }, texto: "Para clientes" }),
        crear("a", { clase: "intro__ancla", attrs: { href: "#como-funciona" }, texto: "Cómo funciona" }),
        crear("a", { clase: "intro__ancla", attrs: { href: "#preguntas" }, texto: "Preguntas" }),
      ]),
      crear(
        "nav",
        { clase: "intro__acciones", attrs: { "aria-label": "Acceso a MiXanab" } },
        [
          enlace(RUTA_ACCESO, { clase: "intro__boton intro__boton--borde", texto: "Iniciar sesión" }),
          enlace(RUTA_CREAR, { clase: "intro__boton intro__boton--solido", texto: "Crear cuenta" }),
        ],
      ),
    ]),
  ]);
}

/** Mini tarjeta decorativa del hero (estática). */
function crearMiniTarjetaHero() {
  return crear("div", { clase: "intro-hero__mini intro-revelado", attrs: { "aria-hidden": "true" } }, [
    crear("p", { clase: "intro-hero__mini-etiqueta", texto: "Nueva solicitud" }),
    crear("p", { clase: "intro-hero__mini-titulo", texto: "Botas de cuero · 3 fotos" }),
    crear("span", { clase: "intro-hero__mini-boton", texto: "Responder" }),
  ]);
}

/** Hero: texto persuasivo y tarjeta del pedido. */
function crearHero() {
  const titulo = crear("h1", { clase: "intro-hero__titulo", attrs: { id: "intro-titulo" } });
  titulo.append("Que lo encuentren los clientes que hoy ", crear("em", { texto: "pasan de largo." }));

  return crear("section", { clase: "intro-hero", attrs: { "aria-labelledby": "intro-titulo" } }, [
    crear("div", { clase: "intro-hero__texto" }, [
      crear("p", { clase: "intro-hero__eyebrow", texto: "Para talabarteros y talleres de calzado · Mérida" }),
      titulo,
      crear("p", {
        clase: "intro-hero__lead",
        texto: "MiXanab pone su taller en el mapa, recibe solicitudes con fotografías del daño y acompaña cada pedido, fase a fase. Solo necesita su celular.",
      }),
      crear("div", { clase: "intro-hero__acciones" }, [
        enlace(RUTA_CREAR, { clase: "intro-boton intro-boton--principal", texto: "Registrar mi taller" }),
        enlace(RUTA_CREAR, { clase: "intro-boton intro-boton--secundario", texto: "Busco un taller" }),
      ]),
      crear("p", { clase: "intro-hero__micro", texto: "Entra con tu correo o con tu cuenta de Google." }),
      crear("p", { clase: "intro-hero__prueba" }, [
        crear("span", { clase: "intro-hero__prueba-icono", attrs: { "aria-hidden": "true" } }, [icono("check", { tam: 14 })]),
        crear("span", { texto: "92 % de los clientes prefiere reparar antes que tirar" }),
      ]),
    ]),
    crear("div", { clase: "intro-hero__tarjeta" }, [crearTarjetaPedido(), crearMiniTarjetaHero()]),
  ]);
}

/** Franja de cifras: problema de visibilidad con datos del informe. */
function crearLoQuePasaHoy() {
  return crear(
    "section",
    { clase: "intro-seccion intro-cifras", attrs: { "aria-labelledby": "intro-hoy-titulo" } },
    [
      crear("div", { clase: "intro-contenedor" }, [
        crear("h2", { clase: "intro-seccion__titulo intro-revelar", attrs: { id: "intro-hoy-titulo" }, texto: "Tus clientes sí te buscan. Pero no te encuentran." }),
        crear(
          "ul",
          { clase: "intro-estadisticas" },
          ESTADISTICAS.map(({ cifra, texto }) =>
            crear("li", { clase: "intro-estadistica intro-revelar" }, [
              crear("p", { clase: "intro-estadistica__cifra", texto: cifra }),
              crear("p", { clase: "intro-estadistica__texto", texto }),
            ]),
          ),
        ),
        crear("p", {
          clase: "intro-fuente intro-revelar",
          texto: "Fuente: investigación del equipo MiXanab en Mérida; el 65 % de los comercios de servicios no usa herramientas digitales (ENDUTIH).",
        }),
      ]),
    ],
  );
}

/** Sección S5: por qué MiXanab (contenido conservado). */
function crearPorQue() {
  const tarjetas = [
    {
      titulo: "Para tu taller",
      texto: "Visibilidad más allá de los clientes de tu calle, tu información en un solo lugar y la posibilidad de competir con grandes franquicias.",
    },
    {
      titulo: "Para tus clientes",
      texto: "Encuentran tu taller y piden su servicio desde el celular, como ya están acostumbrados a hacerlo.",
    },
    {
      titulo: "Si nada cambia",
      texto: "Cada taller que cierra se lleva conocimientos de generaciones. MiXanab moderniza el oficio y lo mantiene vivo.",
    },
  ];

  return crear("section", { clase: "intro-seccion intro-porque", attrs: { "aria-labelledby": "intro-porque-titulo" } }, [
    crear("div", { clase: "intro-contenedor" }, [
      crear("p", { clase: "intro-hero__eyebrow intro-revelar", texto: "El oficio sigue vivo" }),
      crear("h2", { clase: "intro-seccion__titulo intro-revelar", attrs: { id: "intro-porque-titulo" }, texto: "Tu oficio no se acaba. Solo necesita que lo encuentren." }),
      crear("ul", { clase: "intro-porque__lista" }, tarjetas.map(({ titulo, texto }) =>
        crear("li", { clase: "intro-porque__tarjeta intro-revelar" }, [
          crear("h3", { clase: "intro-porque__titulo", texto: titulo }),
          crear("p", { clase: "intro-porque__texto", texto }),
        ]),
      )),
    ]),
  ]);
}

/** Testimonio: la frase de un reparador entrevistado. */
function crearTestimonio() {
  return crear("section", { clase: "intro-seccion intro-testimonio", attrs: { "aria-label": "Testimonio" } }, [
    crear("div", { clase: "intro-contenedor" }, [
      crear("figure", { clase: "intro-testimonio__figura intro-revelar" }, [
        crear("blockquote", { clase: "intro-testimonio__cita" }, [
          "«Si usted estuviera en internet, ",
          crear("em", { texto: "tendría fila de gente aquí afuera." }),
          "»",
        ]),
        crear("figcaption", {
          clase: "intro-testimonio__fuente",
          texto: "Lo que le dicen los clientes jóvenes a un reparador que entrevistamos.",
        }),
      ]),
    ]),
  ]);
}

/** Sección "Cómo empiezas": los tres pasos. */
function crearComoTrabajar() {
  return crear(
    "section",
    { clase: "intro-seccion", attrs: { id: "como-funciona", "aria-labelledby": "intro-pasos-titulo" } },
    [
      crear("div", { clase: "intro-contenedor" }, [
        crear("h2", { clase: "intro-seccion__titulo intro-revelar", attrs: { id: "intro-pasos-titulo" }, texto: "Tres pasos y tu taller ya está visible" }),
        crear(
          "ol",
          { clase: "intro-pasos" },
          PASOS.map(({ numero, titulo, detalle }) =>
            crear("li", { clase: "intro-paso intro-revelar" }, [
              crear("span", { clase: "intro-paso__numero", texto: numero }),
              crear("h3", { clase: "intro-paso__titulo", texto: titulo }),
              detalle === undefined ? null : crear("p", { clase: "intro-paso__detalle", texto: detalle }),
            ]),
          ),
        ),
        crear("div", { clase: "intro-pasos__cta" }, [
          enlace(RUTA_CREAR, { clase: "intro-boton intro-boton--principal", texto: "Registrar mi taller" }),
        ]),
      ]),
    ],
  );
}

/**
 * Pantalla animada dentro de un marco de celular. Dos capas se alternan con CSS;
 * la primera queda visible por defecto para que, con `prefers-reduced-motion`, siga leyéndose.
 * @param {string} etiqueta Nombre visible de la captura.
 * @param {HTMLElement} capaA Primera vista.
 * @param {HTMLElement} capaB Segunda vista.
 * @param {string} nombreA Nombre de la primera vista.
 * @param {string} nombreB Nombre de la segunda vista.
 */
function crearMockup(etiqueta, capaA, capaB, nombreA, nombreB) {
  return crear("figure", { clase: "intro-mockup intro-revelar" }, [
    crear("figcaption", { clase: "intro-mockup__etiqueta" }, [
      crear("span", { clase: "intro-mockup__punto", attrs: { "aria-hidden": "true" } }),
      crear("span", { texto: etiqueta }),
    ]),
    crear("div", { clase: "intro-mockup__marco", attrs: { "aria-hidden": "true" } }, [
      crear("div", { clase: "intro-mockup__barra" }, [
        crear("span", { clase: "intro-mockup__camara" }),
        crear("span", { clase: "intro-mockup__pastilla intro-mockup__pastilla--a", texto: nombreA }),
        crear("span", { clase: "intro-mockup__pastilla intro-mockup__pastilla--b", texto: nombreB }),
      ]),
      crear("div", { clase: "intro-mockup__pantalla" }, [
        crear("div", { clase: "intro-mockup__capa intro-mockup__capa--a" }, [capaA]),
        crear("div", { clase: "intro-mockup__capa intro-mockup__capa--b" }, [capaB]),
      ]),
    ]),
  ]);
}

/** Vista de mapa para la captura del cliente. */
function crearVistaMapa() {
  return crear("div", { clase: "intro-cap intro-cap--mapa" }, [
    crear("div", { clase: "intro-cap__buscador" }, [
      icono("buscar", { tam: 14 }),
      crear("span", { texto: "Buscar taller cercano" }),
    ]),
    crear("div", { clase: "intro-cap__mapa" }, [
      crear("span", { clase: "intro-cap__pin", attrs: { style: "left:22%;top:28%" } }, [icono("ubicacion", { tam: 14 })]),
      crear("span", { clase: "intro-cap__pin", attrs: { style: "left:68%;top:22%" } }, [icono("ubicacion", { tam: 14 })]),
      crear("span", { clase: "intro-cap__pin intro-cap__pin--activo", attrs: { style: "left:48%;top:52%" } }, [icono("ubicacion", { tam: 14 })]),
      crear("span", { clase: "intro-cap__pin", attrs: { style: "left:74%;top:64%" } }, [icono("ubicacion", { tam: 14 })]),
      crear("div", { clase: "intro-cap__tarjeta" }, [
        crear("div", { clase: "intro-cap__tarjeta-top" }, [
          crear("span", { clase: "intro-cap__avatar" }, [icono("tienda", { tam: 14 })]),
          crear("div", { clase: "intro-cap__tarjeta-info" }, [
            crear("p", { clase: "intro-cap__nombre", texto: "Talabartería El Centro" }),
            crear("p", { clase: "intro-cap__meta" }, [
              icono("estrella", { tam: 11 }),
              crear("span", { texto: "4.8 · 1.2 km · Abierto" }),
            ]),
          ]),
        ]),
        crear("span", { clase: "intro-cap__boton", texto: "Ver taller" }),
      ]),
    ]),
  ]);
}

/** Vista de chat para la captura del cliente. */
function crearVistaChat() {
  return crear("div", { clase: "intro-cap intro-cap--chat" }, [
    crear("div", { clase: "intro-cap__chat-cabecera" }, [
      crear("span", { clase: "intro-cap__avatar intro-cap__avatar--chico" }, [icono("tienda", { tam: 12 })]),
      crear("div", {}, [
        crear("p", { clase: "intro-cap__nombre", texto: "Talabartería El Centro" }),
        crear("p", { clase: "intro-cap__meta", texto: "Solicitud #6914 · Botas de cuero" }),
      ]),
    ]),
    crear("div", { clase: "intro-cap__burbujas" }, [
      crear("p", { clase: "intro-cap__burbuja intro-cap__burbuja--otro", texto: "Buen día. Vi las fotos, sí puedo reparar el talón." }),
      crear("p", { clase: "intro-cap__burbuja intro-cap__burbuja--mio", texto: "¿Cuánto sería y para cuándo?" }),
      crear("p", { clase: "intro-cap__burbuja intro-cap__burbuja--otro", texto: "Queda en $280. Te aviso por fases cuando avance." }),
    ]),
    crear("div", { clase: "intro-cap__componer" }, [
      crear("span", { clase: "intro-cap__entrada", texto: "Escribe un mensaje..." }),
      crear("span", { clase: "intro-cap__enviar" }, [icono("enviar", { tam: 14 })]),
    ]),
  ]);
}

/** Vista de tablero/gestión para la captura del taller. */
function crearVistaTablero() {
  return crear("div", { clase: "intro-cap intro-cap--tablero" }, [
    crear("div", { clase: "intro-cap__resumen" }, [
      crear("div", { clase: "intro-cap__dato" }, [
        crear("span", { clase: "intro-cap__dato-num", texto: "3" }),
        crear("span", { clase: "intro-cap__dato-txt", texto: "Nuevas" }),
      ]),
      crear("div", { clase: "intro-cap__dato" }, [
        crear("span", { clase: "intro-cap__dato-num", texto: "5" }),
        crear("span", { clase: "intro-cap__dato-txt", texto: "En proceso" }),
      ]),
      crear("div", { clase: "intro-cap__dato" }, [
        crear("span", { clase: "intro-cap__dato-num", texto: "2" }),
        crear("span", { clase: "intro-cap__dato-txt", texto: "Listas" }),
      ]),
    ]),
    crear("div", { clase: "intro-cap__lista" }, [
      crear("div", { clase: "intro-cap__pedido" }, [
        crear("div", { clase: "intro-cap__pedido-info" }, [
          crear("p", { clase: "intro-cap__nombre", texto: "#6914 · Botas de cuero" }),
          crear("p", { clase: "intro-cap__meta", texto: "María G. · Hace 20 min" }),
        ]),
        crear("span", { clase: "intro-cap__estado intro-cap__estado--nuevo", texto: "Nueva" }),
      ]),
      crear("div", { clase: "intro-cap__pedido" }, [
        crear("div", { clase: "intro-cap__pedido-info" }, [
          crear("p", { clase: "intro-cap__nombre", texto: "#6912 · Cinturón" }),
          crear("p", { clase: "intro-cap__meta", texto: "Carlos R. · Fase 2 de 4" }),
        ]),
        crear("span", { clase: "intro-cap__estado", texto: "En proceso" }),
      ]),
      crear("div", { clase: "intro-cap__pedido" }, [
        crear("div", { clase: "intro-cap__pedido-info" }, [
          crear("p", { clase: "intro-cap__nombre", texto: "#6908 · Bolso" }),
          crear("p", { clase: "intro-cap__meta", texto: "Lucía M. · Lista para recoger" }),
        ]),
        crear("span", { clase: "intro-cap__estado intro-cap__estado--listo", texto: "Lista" }),
      ]),
    ]),
  ]);
}

/** Vista de etapas/fases para la captura del taller. */
function crearVistaFases() {
  const fases = [
    { numero: 1, nombre: "Inspección", estado: "hecha" },
    { numero: 2, nombre: "Desinfección / pretratamiento", estado: "hecha" },
    { numero: 3, nombre: "Limpieza / reparación", estado: "actual" },
    { numero: 4, nombre: "Secado / detallado", estado: "" },
  ];
  return crear("div", { clase: "intro-cap intro-cap--fases" }, [
    crear("div", { clase: "intro-cap__fase-cabecera" }, [
      crear("p", { clase: "intro-cap__etiqueta", texto: "PEDIDO #6914" }),
      crear("p", { clase: "intro-cap__nombre intro-cap__nombre--grande", texto: "Botas de cuero" }),
      crear("p", { clase: "intro-cap__meta", texto: "Cada avance queda registrado con foto." }),
    ]),
    crear("ol", { clase: "intro-cap__pasos" }, fases.map(({ numero, nombre, estado }) =>
      crear("li", { clase: `intro-cap__paso${estado ? ` intro-cap__paso--${estado}` : ""}` }, [
        crear("span", { clase: "intro-cap__paso-marca" }, [
          estado === "hecha" ? icono("check", { tam: 12 }) : crear("span", { texto: String(numero) }),
        ]),
        crear("span", { clase: "intro-cap__paso-nombre", texto: nombre }),
        estado === "actual" ? crear("span", { clase: "intro-cap__paso-estado", texto: "En curso" }) : null,
      ]),
    )),
    crear("div", { clase: "intro-cap__accion" }, [
      crear("span", { clase: "intro-cap__boton intro-cap__boton--ancho", texto: "Actualizar fase" }),
    ]),
  ]);
}

/**
 * Crea una fila de función (texto + visual) para la sección de audiencia.
 * @param {string} titulo
 * @param {string} texto
 * @param {HTMLElement} visual
 * @param {boolean} invertida
 */
function crearFilaAudiencia(titulo, texto, visual, invertida) {
  return crear("article", { clase: `intro-audiencia__fila${invertida ? " intro-audiencia__fila--inversa" : ""} intro-revelar` }, [
    crear("div", { clase: "intro-audiencia__copia" }, [
      crear("h3", { clase: "intro-audiencia__titulo", texto: titulo }),
      crear("p", { clase: "intro-audiencia__texto", texto }),
    ]),
    crear("div", { clase: "intro-audiencia__visual" }, [visual]),
  ]);
}

/** Panel con filas para un público. */
function crearPanelAudiencia({ id, etiquetaId, pestañaId, filas, botonTexto, botonRuta, oculto }) {
  return crear(
    "section",
    {
      clase: "intro-audiencia__panel",
      attrs: {
        role: "tabpanel",
        id,
        "aria-labelledby": pestañaId,
        ...(oculto ? { hidden: "" } : {}),
      },
    },
    [
      crear("h3", { clase: "oculto-visual", attrs: { id: etiquetaId }, texto: etiquetaId === "intro-tab-talleres-label" ? "Para talleres" : "Para clientes" }),
      ...filas,
      crear("div", { clase: "intro-audiencia__cta" }, [
        enlace(botonRuta, { clase: "intro-boton intro-boton--principal", texto: botonTexto }),
      ]),
    ],
  );
}

/** Sección S3: selector de audiencia con filas alternadas. */
function crearAudiencia() {
  const tabTalleres = crear("button", {
    clase: "intro-audiencia__tab intro-audiencia__tab--activa",
    attrs: { role: "tab", id: "tab-talleres", "aria-selected": "true", "aria-controls": "panel-talleres", type: "button", tabindex: "0" },
    texto: "Para talleres",
  });
  const tabClientes = crear("button", {
    clase: "intro-audiencia__tab",
    attrs: { role: "tab", id: "tab-clientes", "aria-selected": "false", "aria-controls": "panel-clientes", type: "button", tabindex: "-1" },
    texto: "Para clientes",
  });

  const filasTalleres = [
    crearFilaAudiencia(
      "Sal en el mapa, donde la gente ya busca.",
      "Tu taller con dirección, horario, fotos, servicios y precio desde. Los clientes de Mérida te encuentran por colonia, por tipo de servicio o porque estás abierto ahora.",
      crearMockup("Mapa de talleres", crearVistaMapa(), crearVistaTablero(), "Mapa", "Tablero"),
      false,
    ),
    crearFilaAudiencia(
      "Recibe solicitudes con fotos y cotiza desde el celular.",
      "El cliente cuenta qué le pasó a su calzado y sube fotos. Tú respondes con presupuesto y fecha de entrega, y conversan en el chat de la app.",
      crearMockup("Chat y presupuesto", crearVistaChat(), crearVistaFases(), "Chat", "Etapas"),
      true,
    ),
    crearFilaAudiencia(
      "Lleva cada pedido por fases.",
      "Inspección, desinfección o pretratamiento, limpieza o reparación, y secado o detallado. Subes una foto en cada cambio de fase y tu cliente ve el avance.",
      crearMockup("Seguimiento por fases", crearVistaFases(), crearVistaTablero(), "Etapas", "Tablero"),
      false,
    ),
  ];

  const filasClientes = [
    crearFilaAudiencia(
      "Encuentra un taller cerca de ti.",
      "Mira talleres de calzado y talabartería en el mapa de Mérida, con calificación, distancia, precio desde y si están abiertos.",
      crearMockup("Mapa de Mérida", crearVistaMapa(), crearVistaChat(), "Mapa", "Chat"),
      false,
    ),
    crearFilaAudiencia(
      "Pide tu cotización con fotos.",
      "Cuenta qué necesita tu calzado, adjunta fotos y recibe un presupuesto con monto y fecha antes de decidir. Pagas al recoger.",
      crearMockup("Solicitud y chat", crearVistaChat(), crearVistaMapa(), "Chat", "Mapa"),
      true,
    ),
    crearFilaAudiencia(
      "Sigue tu pedido paso a paso.",
      "Ve en qué fase va tu reparación y recibe una foto en cada cambio.",
      crearMockup("Seguimiento del pedido", crearVistaFases(), crearVistaChat(), "Etapas", "Chat"),
      false,
    ),
  ];

  const panelTalleres = crearPanelAudiencia({
    id: "panel-talleres",
    etiquetaId: "intro-tab-talleres-label",
    pestañaId: "tab-talleres",
    filas: filasTalleres,
    botonTexto: "Registrar mi taller",
    botonRuta: RUTA_CREAR,
    oculto: false,
  });
  // Progressive enhancement: JS will hide inactive panel.
  const panelClientes = crearPanelAudiencia({
    id: "panel-clientes",
    etiquetaId: "intro-tab-clientes-label",
    pestañaId: "tab-clientes",
    filas: filasClientes,
    botonTexto: "Busco un taller",
    botonRuta: RUTA_CREAR,
    oculto: false,
  });

  const tabs = [tabTalleres, tabClientes];
  const paneles = [panelTalleres, panelClientes];

  /** @param {number} indice */
  const activar = (indice) => {
    tabs.forEach((tab, i) => {
      const activa = i === indice;
      tab.setAttribute("aria-selected", activa ? "true" : "false");
      tab.setAttribute("tabindex", activa ? "0" : "-1");
      tab.classList.toggle("intro-audiencia__tab--activa", activa);
      paneles[i].toggleAttribute("hidden", !activa);
    });
  };

  // Activate first tab by default (JS present).
  activar(0);

  tabs.forEach((tab, indice) => {
    tab.addEventListener("click", () => activar(indice));
    tab.addEventListener("keydown", (evento) => {
      const { key } = evento;
      let siguiente = indice;
      if (key === "ArrowRight" || key === "ArrowDown") siguiente = (indice + 1) % tabs.length;
      else if (key === "ArrowLeft" || key === "ArrowUp") siguiente = (indice - 1 + tabs.length) % tabs.length;
      else if (key === "Home") siguiente = 0;
      else if (key === "End") siguiente = tabs.length - 1;
      else return;
      evento.preventDefault();
      activar(siguiente);
      tabs[siguiente].focus();
    });
  });

  // Anchor support: #para-talleres / #para-clientes opens tab.
  const aplicarHash = () => {
    const hash = window.location.hash;
    if (hash === "#para-talleres") { activar(0); document.getElementById("para-talleres")?.scrollIntoView?.({ block: "start" }); }
    if (hash === "#para-clientes") { activar(1); document.getElementById("para-clientes")?.scrollIntoView?.({ block: "start" }); }
  };
  window.addEventListener("hashchange", aplicarHash);
  alSalir(() => window.removeEventListener("hashchange", aplicarHash));
  // Apply on load (after render).
  setTimeout(aplicarHash, 0);

  return crear("section", { clase: "intro-seccion intro-audiencia", attrs: { id: "audiencia", "aria-labelledby": "intro-audiencia-titulo" } }, [
    crear("div", { clase: "intro-contenedor" }, [
      crear("p", { clase: "intro-hero__eyebrow intro-revelar", texto: "Cómo funciona" }),
      crear("h2", { clase: "intro-seccion__titulo intro-revelar", attrs: { id: "intro-audiencia-titulo" }, texto: "Una app, dos lados" }),
      crear("p", { clase: "intro-muestra__lead intro-revelar", texto: "Talleres y clientes en el mismo lugar." }),
      crear("span", { attrs: { id: "para-talleres" }, clase: "intro-audiencia__ancla" }),
      crear("span", { attrs: { id: "para-clientes" }, clase: "intro-audiencia__ancla" }),
      crear("div", { clase: "intro-audiencia__tabs", attrs: { role: "tablist", "aria-label": "Elige tu perfil" } }, [tabTalleres, tabClientes]),
      panelTalleres,
      panelClientes,
    ]),
  ]);
}

const CAPACIDADES = Object.freeze([
  "Perfil del taller",
  "Mapa de Mérida",
  "Catálogo con precios base",
  "Solicitudes con fotos",
  "Presupuestos con fecha",
  "Chat directo",
  "Seguimiento por fases",
  "Avisos",
  "Calificaciones",
  "Pago al recoger",
  "Tema claro y oscuro",
  "Funciona en tu celular",
]);

/** Sección S4: capacidades en chips no interactivos. */
function crearChips() {
  return crear("section", { clase: "intro-seccion intro-chips", attrs: { "aria-labelledby": "intro-chips-titulo" } }, [
    crear("div", { clase: "intro-contenedor" }, [
      crear("p", { clase: "intro-hero__eyebrow intro-revelar", texto: "Sin salir de la app" }),
      crear("h2", { clase: "intro-seccion__titulo intro-revelar", attrs: { id: "intro-chips-titulo" }, texto: "Todo en un solo lugar" }),
      crear("ul", { clase: "intro-chips__lista intro-revelar" }, CAPACIDADES.map((texto) =>
        crear("li", { clase: "intro-chip", texto }),
      )),
    ]),
  ]);
}

const PREGUNTAS = Object.freeze([
  {
    pregunta: "¿Necesito saber de tecnología?",
    respuesta: "No. MiXanab está hecho para celulares sencillos y poco internet. Si ya usas WhatsApp, puedes usar MiXanab.",
  },
  {
    pregunta: "¿Funciona en mi celular?",
    respuesta: "Sí. Es una app web que se adapta al celular y a la computadora, y no necesitas descargarla de una tienda.",
  },
  {
    pregunta: "¿Cómo me pagan?",
    respuesta: "El cliente paga al recoger su pedido, directamente en el taller.",
  },
  {
    pregunta: "¿Cómo sé si un taller es de confianza?",
    respuesta: "Cada taller muestra calificación, fotos y servicios, y puedes seguir tu pedido por fases, con una foto en cada cambio.",
  },
  {
    pregunta: "¿Funciona fuera de Mérida?",
    respuesta: "Por ahora MiXanab opera en Mérida, Yucatán.",
  },
  {
    pregunta: "¿Puedo cambiar de rol después?",
    respuesta: "Al crear tu cuenta eliges si eres cliente o artesano, y ese rol no se puede cambiar después.",
  },
]);

/** Sección S8: preguntas frecuentes con acordeón nativo. */
function crearPreguntas() {
  return crear("section", { clase: "intro-seccion intro-faq", attrs: { id: "preguntas", "aria-labelledby": "intro-faq-titulo" } }, [
    crear("div", { clase: "intro-contenedor" }, [
      crear("p", { clase: "intro-hero__eyebrow intro-revelar", texto: "Antes de empezar" }),
      crear("h2", { clase: "intro-seccion__titulo intro-revelar", attrs: { id: "intro-faq-titulo" }, texto: "Preguntas frecuentes" }),
      crear("div", { clase: "intro-faq__lista intro-revelar" }, PREGUNTAS.map(({ pregunta, respuesta }) =>
        crear("details", { clase: "intro-faq__item", attrs: { name: "faq" } }, [
          crear("summary", { clase: "intro-faq__pregunta" }, [
            crear("span", { texto: pregunta }),
            crear("span", { clase: "intro-faq__chevron", attrs: { "aria-hidden": "true" } }),
          ]),
          crear("p", { clase: "intro-faq__respuesta", texto: respuesta }),
        ]),
      )),
    ]),
  ]);
}

/** Sección S9 (talón con dos botones) y S10 (pie por columnas). */
function crearCierre() {
  return crear("section", { clase: "intro-cierre", attrs: { "aria-labelledby": "intro-cierre-titulo" } }, [
    crear("div", { clase: "intro-contenedor intro-cierre__zona" }, [
      crear("div", { clase: "intro-cierre__talon intro-revelar" }, [
        crear("span", { clase: "intro-cierre__ojal", attrs: { "aria-hidden": "true" } }),
        crear("h2", { clase: "intro-cierre__titulo", attrs: { id: "intro-cierre-titulo" }, texto: "Tu oficio tiene clientes. Ayúdalos a encontrarte." }),
        crear("div", { clase: "intro-cierre__acciones" }, [
          enlace(RUTA_CREAR, { clase: "intro-boton intro-boton--principal", texto: "Registrar mi taller" }),
          enlace(RUTA_CREAR, { clase: "intro-boton intro-boton--secundario", texto: "Busco un taller" }),
        ]),
      ]),
    ]),
    crear("footer", { clase: "intro-pie" }, [
      crear("div", { clase: "intro-contenedor intro-pie__interior" }, [
        crear("div", { clase: "intro-pie__marca" }, [
          crearMarca(),
          crear("p", { clase: "intro-pie__frase", texto: "No lo tires, restáuralo." }),
        ]),
        crear("nav", { clase: "intro-pie__columna", attrs: { "aria-label": "Producto" } }, [
          crear("h3", { clase: "intro-pie__titulo", texto: "Producto" }),
          crear("a", { clase: "intro-pie__enlace", attrs: { href: "#para-talleres" }, texto: "Para talleres" }),
          crear("a", { clase: "intro-pie__enlace", attrs: { href: "#para-clientes" }, texto: "Para clientes" }),
          crear("a", { clase: "intro-pie__enlace", attrs: { href: "#como-funciona" }, texto: "Cómo funciona" }),
          crear("a", { clase: "intro-pie__enlace", attrs: { href: "#preguntas" }, texto: "Preguntas" }),
        ]),
        crear("nav", { clase: "intro-pie__columna", attrs: { "aria-label": "Cuenta y legal" } }, [
          crear("h3", { clase: "intro-pie__titulo", texto: "Cuenta y legal" }),
          enlace(RUTA_CREAR, { clase: "intro-pie__enlace", texto: "Crear cuenta" }),
        ]),
      ]),
      crear("div", { clase: "intro-contenedor" }, [
        crear("p", { clase: "intro-pie__legal", texto: "© 2026 MiXanab · Mérida, Yuc." }),
      ]),
    ]),
  ]);
}

/**
 * Anima las secciones cada vez que entran en pantalla: al salir por completo se reinicia el efecto,
 * así que al volver a pasar por ellas (o al regresar a la página) se ven igual que la primera vez.
 * Sin `IntersectionObserver` o con `prefers-reduced-motion`, todo aparece de inmediato y sin ciclo.
 * @param {HTMLElement} raiz
 */
function animarApariciones(raiz) {
  const elementos = [...raiz.querySelectorAll(".intro-revelar")];
  const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  if (media?.matches === true || !("IntersectionObserver" in window)) {
    elementos.forEach((elemento) => elemento.classList.add("intro-revelado"));
    return;
  }

  const observador = new IntersectionObserver(
    (entradas) => {
      for (const entrada of entradas) {
        if (!entrada.isIntersecting) {
          // Ya está fuera de la vista: se reinicia para que la próxima entrada vuelva a animarse.
          entrada.target.classList.remove("intro-revelado");
        } else if (entrada.intersectionRatio >= 0.12) {
          entrada.target.classList.add("intro-revelado");
        }
      }
    },
    { threshold: [0, 0.12] },
  );
  elementos.forEach((elemento) => observador.observe(elemento));
  alSalir(() => observador.disconnect());
}

/** @returns {Node} */
export function renderIntroduccion() {
  // Con sesión activa la introducción no se muestra: se va directo al producto (lógica existente).
  if (!USAR_API_SIMULADA) {
    obtenerPerfilActual()
      .then((perfil) => {
        if (perfil !== null) ir(destinoPorPerfil(perfil));
      })
      .catch(() => {});
  }

  const pantalla = crearPantalla({ clase: "intro" }, [
    crearCostura("escritorio", "fluido"),
    crearCostura("movil", "fluido"),
    crear("div", { clase: "intro__grano", attrs: { "aria-hidden": "true" } }),
    crearBarra(),
    crearHero(),
    crearLoQuePasaHoy(),
    crearAudiencia(),
    crearChips(),
    crearPorQue(),
    crearTestimonio(),
    crearComoTrabajar(),
    crearPreguntas(),
    crearCierre(),
  ]);

  animarApariciones(pantalla);
  ocultarCarga();
  return pantalla;
}
