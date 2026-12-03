// Introducción pública (landing) para talleres: explica el problema, lo que ofrece MiXanab,
// un testimonio y los tres pasos. Solo enlaza a la pantalla de acceso existente; no tiene formularios.
import { USAR_API_SIMULADA } from "../../../../../apis/config.js";
import { alSalir } from "../../../ui/ciclo.js";
import { crearCostura } from "../../../ui/costura.js";
import { crear, enlace, ir } from "../../../ui/dom.js";
import { icono } from "../../../ui/iconos.js";
import { crearMarca, crearPantalla } from "../../../ui/layout.js";
import { NOMBRE_FASE } from "../../orders/fases.js";
import { destinoPorPerfil, obtenerPerfilActual } from "../guardia.js";

// Todos los accesos entran al primer paso del flujo: la bienvenida de acceso, que ramifica a entrar o crear cuenta.
const RUTA_ACCESO = "/acceso";

const FASES = Object.freeze([1, 2, 3, 4].map((numero) => ({ numero, nombre: NOMBRE_FASE[numero] })));

const ESTADISTICAS = Object.freeze([
  {
    cifra: "80%",
    texto:
      "de los jóvenes buscan primero en internet cuando algo se les rompe. Si tu taller no aparece ahí, para ellos no existes.",
  },
  {
    cifra: "70%",
    texto: "se rinden y compran algo nuevo si no encuentran un taller cerca. Ese cliente era tuyo.",
  },
  {
    cifra: "92%",
    texto:
      "prefieren reparar antes que tirar. No hay que convencerlos de nada: ya quieren reparar, solo no te encuentran.",
  },
  {
    cifra: "45%",
    texto:
      "han caído los ingresos de los talleres tradicionales en la última década. No es que el oficio se acabó: es que los clientes dejaron de encontrarlos.",
  },
]);

const SERVICIOS = Object.freeze([
  {
    icono: "mapa",
    titulo: "Sal en el mapa",
    texto:
      "Tu taller aparece en el mapa con dirección, horario, fotos y servicios, donde los jóvenes ya buscan. Dejas de depender de que pasen por tu calle.",
  },
  {
    icono: "camara",
    titulo: "Cotiza desde el celular",
    texto:
      "El cliente te manda fotos del daño desde su casa y tú le respondes con el presupuesto. Sin que tenga que ir al taller solo a preguntar el precio.",
  },
  {
    icono: "pedidos",
    titulo: "Catálogo con precios base",
    texto:
      "Tus servicios y precios base siempre a la vista. El cliente llega sabiendo qué haces y cuánto cuesta, y tú los actualizas cuando quieras.",
  },
  {
    icono: "chat",
    titulo: "Chat directo en la app",
    texto:
      "El cliente te escribe desde la app con un toque, con el folio de su solicitud ya cargado: sabes de qué habla antes de responder.",
  },
  {
    icono: "tablero",
    titulo: "Ordena por fases",
    texto:
      "Tus trabajos ordenados por fase: solicitudes, en proceso y listos para entregar. Se acabó llevar todo en la libreta y en la memoria.",
  },
  {
    icono: "estrella",
    titulo: "Gana confianza",
    texto:
      "Reseñas y fotos de tus trabajos. El cliente nuevo no te conoce: que tu trabajo hable por ti antes de que llegue.",
  },
]);

const PASOS = Object.freeze([
  {
    numero: 1,
    titulo: "Crea tu cuenta",
    detalle: "Regístrate como taller en minutos, desde tu celular. Solo te pide tus datos y una foto de tu identificación.",
  },
  {
    numero: 2,
    titulo: "Arma tu taller",
    detalle: "Sube tus servicios, tus precios base y tus fotos. Tu taller queda listo para que lo encuentren.",
  },
  {
    numero: 3,
    titulo: "Recibe y entrega",
    detalle: "Recibe solicitudes, responde con tu presupuesto y entrega el trabajo. El cliente paga al recoger.",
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

/** Barra superior fija: marca a la izquierda y los dos accesos a la derecha. */
function crearBarra() {
  return crear("header", { clase: "intro__barra" }, [
    crear("div", { clase: "intro__barra-interior" }, [
      crear("div", { clase: "intro__marca" }, [crearMarca()]),
      crear(
        "nav",
        { clase: "intro__acciones", attrs: { "aria-label": "Acceso a MiXanab" } },
        [
          enlace(RUTA_ACCESO, { clase: "intro__boton intro__boton--borde", texto: "Iniciar sesión" }),
          enlace(RUTA_ACCESO, { clase: "intro__boton intro__boton--solido", texto: "Crear cuenta" }),
        ],
      ),
    ]),
  ]);
}

/** Hero: texto persuasivo y tarjeta del pedido. */
function crearHero() {
  const titulo = crear("h1", { clase: "intro-hero__titulo", attrs: { id: "intro-titulo" } });
  titulo.append("Que te encuentren los clientes que hoy ", crear("em", { texto: "pasan de largo." }));

  return crear("section", { clase: "intro-hero", attrs: { "aria-labelledby": "intro-titulo" } }, [
    crear("div", { clase: "intro-hero__texto" }, [
      crear("p", { clase: "intro-hero__eyebrow", texto: "Para talabarteros y talleres de calzado · Mérida" }),
      titulo,
      crear("p", {
        clase: "intro-hero__lead",
        texto: "MiXanab pone tu taller en el mapa, te manda solicitudes con fotos del daño y te deja llevar cada pedido por fases. Con tu celular basta.",
      }),
      crear("div", { clase: "intro-hero__acciones" }, [
        enlace(RUTA_ACCESO, { clase: "intro-boton intro-boton--principal", texto: "Registrar mi taller" }),
        enlace(RUTA_ACCESO, {
          clase: "intro-hero__enlace",
          texto: "¿Vienes a reparar algo? Crea tu cuenta de cliente",
        }),
      ]),
    ]),
    crear("div", { clase: "intro-hero__tarjeta" }, [crearTarjetaPedido()]),
  ]);
}

/** Sección "Lo que pasa hoy": cuatro tarjetas con las cifras y la fuente. */
function crearLoQuePasaHoy() {
  return crear(
    "section",
    { clase: "intro-seccion", attrs: { "aria-labelledby": "intro-hoy-titulo" } },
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
          texto: "Investigación en Mérida y datos de la ENDUTIH: el 65% de los comercios de servicios no usa herramientas digitales.",
        }),
        crear("p", {
          clase: "intro-cierre-texto intro-revelar",
          texto:
            "El 90% de los talleres no aparece en internet. Por eso, de cada 100 personas que buscan un taller, menos de 15 logran encontrar uno.",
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
        crear("h2", { clase: "intro-seccion__titulo intro-revelar", attrs: { id: "intro-damos-titulo" }, texto: "Todo lo que necesitas para que te encuentren y te llegue más trabajo" }),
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
          texto: "Funciona en celulares sencillos y con poco internet. Tú sabes de piel y pegamento; de tecnología no necesitas saber nada.",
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
    { clase: "intro-seccion", attrs: { "aria-labelledby": "intro-pasos-titulo" } },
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
      ]),
    ],
  );
}

/** Cierre con la llamada a la acción final y el pie de página. */
function crearCierre() {
  return crear("section", { clase: "intro-cierre", attrs: { "aria-labelledby": "intro-cierre-titulo" } }, [
    crear("div", { clase: "intro-contenedor intro-cierre__interior" }, [
      crear("h2", { clase: "intro-cierre__titulo", attrs: { id: "intro-cierre-titulo" }, texto: "Tu oficio tiene clientes. Ayúdalos a encontrarte." }),
      enlace(RUTA_ACCESO, { clase: "intro-boton intro-boton--principal", texto: "Registrar mi taller" }),
    ]),
    crear("footer", { clase: "intro-pie" }, [
      crear("div", { clase: "intro-contenedor intro-pie__interior" }, [
        crear("div", { clase: "intro-pie__marca" }, [crearMarca()]),
        crear("p", { clase: "intro-pie__frase", texto: "No lo tires, restáurala." }),
      ]),
    ]),
  ]);
}

/**
 * Muestra las secciones al hacer scroll (una sola vez). Sin `IntersectionObserver` o con
 * `prefers-reduced-motion`, todo aparece de inmediato.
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
        if (!entrada.isIntersecting) continue;
        entrada.target.classList.add("intro-revelado");
        observador.unobserve(entrada.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.1 },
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
    crearCostura("escritorio"),
    crearCostura("movil"),
    crear("div", { clase: "intro__grano", attrs: { "aria-hidden": "true" } }),
    crearBarra(),
    crearHero(),
    crearLoQuePasaHoy(),
    crearQueTeDamos(),
    crearTestimonio(),
    crearComoTrabajar(),
    crearCierre(),
  ]);

  animarApariciones(pantalla);
  return pantalla;
}
