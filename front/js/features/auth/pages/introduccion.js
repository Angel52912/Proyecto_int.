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
    cifra: "92%",
    texto: "prefiere reparar antes que desechar. La demanda existe; el reto es la visibilidad.",
  },
  {
    cifra: "80%",
    texto:
      "de los jóvenes busca primero en internet cuando algo se rompe. Si su taller no aparece ahí, para ellos no existe.",
  },
  {
    cifra: "70%",
    texto: "desiste y compra algo nuevo si no encuentra un taller cerca. Ese cliente ya estaba listo para reparar.",
  },
  {
    cifra: "45%",
    texto:
      "es la caída de los ingresos netos de los talleres tradicionales en la última década. El oficio sigue vivo: los clientes dejaron de encontrarlos.",
  },
]);

const SERVICIOS = Object.freeze([
  {
    icono: "mapa",
    titulo: "Presencia en el mapa",
    texto:
      "Su taller, con dirección, horario, fotografías y servicios, en el mapa donde los clientes ya buscan. Su ubicación deja de ser una limitación.",
  },
  {
    icono: "camara",
    titulo: "Cotización desde el celular",
    texto:
      "El cliente le envía fotografías del daño desde su casa y usted responde con el presupuesto. No necesita acudir al taller solo para preguntar el precio.",
  },
  {
    icono: "pedidos",
    titulo: "Catálogo con precios base",
    texto:
      "Sus servicios y precios base, siempre a la vista. El cliente llega sabiendo qué ofrece y cuánto cuesta; usted los actualiza cuando lo desee.",
  },
  {
    icono: "chat",
    titulo: "Chat directo en la app",
    texto:
      "El cliente le escribe desde la app con el folio de su solicitud ya cargado: usted conoce el caso antes de responder.",
  },
  {
    icono: "tablero",
    titulo: "Control por fases",
    texto:
      "Sus trabajos, ordenados por fase: solicitudes, en proceso y listos para entregar. Todo registrado en un solo lugar, sin depender de la libreta ni de la memoria.",
  },
  {
    icono: "estrella",
    titulo: "Reputación y confianza",
    texto:
      "Reseñas y fotografías de sus trabajos. El cliente nuevo aún no lo conoce: su trabajo y su reputación lo presentan antes de que llegue.",
  },
]);

const PASOS = Object.freeze([
  {
    numero: 1,
    titulo: "Cree su cuenta",
    detalle:
      "Regístrese como taller en minutos, desde su celular. Únicamente se requieren sus datos y una fotografía de su identificación.",
  },
  {
    numero: 2,
    titulo: "Arme su taller",
    detalle: "Registre sus servicios, sus precios base y sus fotografías. Su taller queda listo para que lo encuentren.",
  },
  {
    numero: 3,
    titulo: "Reciba y entregue",
    detalle: "Reciba solicitudes, responda con su presupuesto y entregue el trabajo. El pago se realiza al recoger.",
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

/** Sección "Lo que pasa hoy": cuatro tarjetas con las cifras y la fuente. */
function crearLoQuePasaHoy() {
  return crear(
    "section",
    { clase: "intro-seccion", attrs: { "aria-labelledby": "intro-hoy-titulo" } },
    [
      crear("div", { clase: "intro-contenedor" }, [
        crear("h2", { clase: "intro-seccion__titulo intro-revelar", attrs: { id: "intro-hoy-titulo" }, texto: "Sus clientes sí lo buscan. Pero no lo encuentran." }),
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
          texto: "Investigación en Mérida y datos de la ENDUTIH: el 65% de los comercios de servicios no utiliza herramientas digitales.",
        }),
        crear("p", {
          clase: "intro-cierre-texto intro-revelar",
          texto:
            "En Mérida, nueve de cada diez talleres no tienen presencia en internet. Quien busca en línea rara vez llega a uno de ellos.",
        }),
      ]),
    ],
  );
}

/** Sección "Qué te damos": seis tarjetas con lo que recibe el taller. */
function crearQueTeDamos() {
  return crear(
    "section",
    { clase: "intro-seccion intro-seccion--alterna", attrs: { "aria-labelledby": "intro-damos-titulo" } },
    [
      crear("div", { clase: "intro-contenedor" }, [
        crear("h2", { clase: "intro-seccion__titulo intro-revelar", attrs: { id: "intro-damos-titulo" }, texto: "Todo lo necesario para que lo encuentren y el trabajo llegue a su taller" }),
        crear(
          "ul",
          { clase: "intro-servicios" },
          SERVICIOS.map(({ icono: nombre, titulo, texto }) =>
            crear("li", { clase: "intro-servicio intro-revelar" }, [
              crear("span", { clase: "intro-servicio__icono" }, [icono(nombre, { tam: 22 })]),
              crear("h3", { clase: "intro-servicio__titulo", texto: titulo }),
              crear("p", { clase: "intro-servicio__texto", texto }),
            ]),
          ),
        ),
        crear("p", {
          clase: "intro-cierre-texto intro-revelar",
          texto: "Funciona en celulares sencillos y con poco internet. Usted se encarga del oficio; de la tecnología, nos encargamos nosotros.",
        }),
      ]),
    ],
  );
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
        crear("h2", { clase: "intro-seccion__titulo intro-revelar", attrs: { id: "intro-pasos-titulo" }, texto: "Tres pasos y su taller ya está visible" }),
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

/** Sección visual: capturas animadas de la app para cliente y taller. */
function crearMuestra() {
  return crear("section", { clase: "intro-seccion intro-muestra", attrs: { "aria-labelledby": "intro-muestra-titulo" } }, [
    crear("div", { clase: "intro-contenedor" }, [
      crear("p", { clase: "intro-hero__eyebrow intro-revelar", texto: "Así se ve en la app" }),
      crear("h2", { clase: "intro-seccion__titulo intro-revelar", attrs: { id: "intro-muestra-titulo" }, texto: "Lo que ya existe, funcionando para cada quien" }),
      crear("p", {
        clase: "intro-muestra__lead intro-revelar",
        texto: "MiXanab no se queda en promesas: estos son los módulos reales que usa el cliente para encontrar y dar seguimiento, y el taller para organizar su trabajo.",
      }),
      crear("div", { clase: "intro-muestra__grid" }, [
        crear("div", { clase: "intro-muestra__bloque" }, [
          crear("div", { clase: "intro-muestra__texto intro-revelar" }, [
            crear("p", { clase: "intro-muestra__rol", texto: "Para quien busca reparar" }),
            crear("h3", { clase: "intro-muestra__subtitulo", texto: "Encuentra un taller y sigue tu pedido sin perderte" }),
            crear("ul", { clase: "intro-muestra__puntos" }, [
              crear("li", {}, [icono("mapa", { tam: 16 }), crear("span", { texto: "Mapa con talleres cercanos, horarios y calificación." })]),
              crear("li", {}, [icono("chat", { tam: 16 }), crear("span", { texto: "Chat directo con el taller y el folio de tu solicitud a la mano." })]),
            ]),
          ]),
          crearMockup("Vista del cliente", crearVistaMapa(), crearVistaChat(), "Mapa", "Chat"),
        ]),
        crear("div", { clase: "intro-muestra__bloque intro-muestra__bloque--inverso" }, [
          crear("div", { clase: "intro-muestra__texto intro-revelar" }, [
            crear("p", { clase: "intro-muestra__rol", texto: "Para el taller" }),
            crear("h3", { clase: "intro-muestra__subtitulo", texto: "Controla tus pedidos y muestra el avance real" }),
            crear("ul", { clase: "intro-muestra__puntos" }, [
              crear("li", {}, [icono("tablero", { tam: 16 }), crear("span", { texto: "Tablero con solicitudes nuevas, en proceso y listas para entregar." })]),
              crear("li", {}, [icono("pedidos", { tam: 16 }), crear("span", { texto: "Cada trabajo avanza por etapas con registro claro para el cliente." })]),
            ]),
          ]),
          crearMockup("Vista del taller", crearVistaTablero(), crearVistaFases(), "Tablero", "Etapas"),
        ]),
      ]),
    ]),
  ]);
}

/** Cierre con la llamada a la acción final y el pie de página. */
function crearCierre() {
  return crear("section", { clase: "intro-cierre", attrs: { "aria-labelledby": "intro-cierre-titulo" } }, [
    crear("div", { clase: "intro-contenedor intro-cierre__interior" }, [
      crear("h2", { clase: "intro-cierre__titulo", attrs: { id: "intro-cierre-titulo" }, texto: "Su oficio tiene clientes. Ayúdelos a encontrarlo." }),
      enlace(RUTA_CREAR, { clase: "intro-boton intro-boton--principal", texto: "Registrar mi taller" }),
    ]),
    crear("footer", { clase: "intro-pie" }, [
      crear("div", { clase: "intro-contenedor intro-pie__interior" }, [
        crear("div", { clase: "intro-pie__marca" }, [crearMarca()]),
        crear("p", { clase: "intro-pie__frase", texto: "No lo tires, restáuralo." }),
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
    crearQueTeDamos(),
    crearMuestra(),
    crearTestimonio(),
    crearComoTrabajar(),
    crearCierre(),
  ]);

  animarApariciones(pantalla);
  ocultarCarga();
  return pantalla;
}
