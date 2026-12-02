// 01 · Bienvenida (CU-01): talón de entrada con acceso con Google o correo, y entrada al registro.
import { USAR_API_SIMULADA } from "../../../../../apis/config.js";
import { validarCorreo } from "../../../../../apis/lib/validate.js";
import { alSalir } from "../../../ui/ciclo.js";
import { crearCostura } from "../../../ui/costura.js";
import { crear, enlace, ir } from "../../../ui/dom.js";
import { icono } from "../../../ui/iconos.js";
import { crearMarca, crearPantalla } from "../../../ui/layout.js";
import { mensajeDeError } from "../../../ui/mensajes.js";
import { NOMBRE_FASE } from "../../orders/fases.js";
import { codigoPendiente, continuarTrasEntrar, datosAcceso, guardarDatosAcceso, marcarCodigoPendiente } from "../flujo.js";
import { destinoPorPerfil, obtenerPerfilActual } from "../guardia.js";
import { api } from "../index.js";
import { crearPasoCodigo } from "./codigo.js";

/** Pasos del registro: Cuenta → Código → Rol → Perfil. */
export const PASOS_REGISTRO = Object.freeze(["Cuenta", "Código", "Rol", "Perfil"]);

/** Mensajes cortos de confianza del bloque inferior del hero. */
const BENEFICIOS = Object.freeze([
  { icono: "mapa", texto: "Talleres cerca de ti" },
  { icono: "reloj", texto: "Seguimiento por fases" },
  { icono: "dinero", texto: "Pagas al recoger" },
]);

/** Patrón de correo del acceso: exige al menos dos letras después del punto. */
const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MENSAJE_INCOMPLETO = "Revisa el correo: parece incompleto.";

const SVG = "http://www.w3.org/2000/svg";

/**
 * Indicador "Paso 2 de 4 · Código" con barra de 4 segmentos, para las pantallas del registro.
 * @param {number} actual 1 a 4.
 * @returns {HTMLElement}
 */
export function crearPasosRegistro(actual) {
  const total = PASOS_REGISTRO.length;
  return crear("div", { clase: "acceso__pasos" }, [
    crear("p", { clase: "acceso__pasos-texto", texto: `Paso ${actual} de ${total} · ${PASOS_REGISTRO[actual - 1]}` }),
    crear(
      "div",
      { clase: "acceso__pasos-barra", attrs: { role: "progressbar", "aria-valuemin": 1, "aria-valuemax": total, "aria-valuenow": actual, "aria-label": "Avance del registro" } },
      PASOS_REGISTRO.map((_, i) => crear("span", { clase: `acceso__pasos-segmento${i < actual ? " acceso__pasos-segmento--hecho" : ""}` })),
    ),
  ]);
}

// La marca vive en ui/layout.js; se reexporta para no romper importaciones existentes.
export { crearMarca };

/**
 * Crea un nodo SVG con atributos.
 * @param {string} etiqueta
 * @param {Record<string, string | number>} attrs
 * @returns {SVGElement}
 */
function nodoSvg(etiqueta, attrs) {
  const nodo = document.createElementNS(SVG, etiqueta);
  for (const [nombre, valor] of Object.entries(attrs)) nodo.setAttribute(nombre, String(valor));
  return nodo;
}

/** Logo oficial de Google en cuatro colores, dibujado como SVG para no depender de imágenes externas. */
function crearLogoGoogle() {
  const svg = /** @type {SVGSVGElement} */ (nodoSvg("svg", { viewBox: "0 0 18 18", class: "acceso__google-logo", "aria-hidden": "true", focusable: "false" }));
  const partes = [
    ["#4285F4", "M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"],
    ["#34A853", "M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"],
    ["#FBBC05", "M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"],
    ["#EA4335", "M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"],
  ];
  for (const [color, trazo] of partes) {
    svg.append(nodoSvg("path", { fill: color, d: trazo }));
  }
  return svg;
}

/** Flecha del botón Continuar. */
function crearFlecha() {
  const svg = /** @type {SVGSVGElement} */ (nodoSvg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" }));
  svg.append(nodoSvg("path", { d: "M5 12h14M13 6l6 6-6 6" }));
  return svg;
}

/**
 * Recorre la tarjeta decorativa de fases (1 → 4 → 1). Es solo adorno: no anuncia ni atrapa el foco.
 * Con `prefers-reduced-motion` (o sin `matchMedia`, como en las pruebas) se queda fija en la Fase 2.
 * @param {HTMLElement} tarjeta
 */
function animarTarjeta(tarjeta) {
  const chip = /** @type {HTMLElement} */ (tarjeta.querySelector(".track-chip"));
  const nombre = /** @type {HTMLElement} */ (tarjeta.querySelector(".track-nombre"));
  const segmentos = [...tarjeta.querySelectorAll(".steps i")];

  /** @param {number} fase */
  const pintar = (fase) => {
    chip.textContent = `Fase ${fase} de 4`;
    nombre.textContent = NOMBRE_FASE[fase];
    segmentos.forEach((segmento, i) => segmento.classList.toggle("on", i < fase));
    for (const texto of [chip, nombre]) {
      texto.classList.remove("track-cambio--activo");
      // Reinicia la animación para que el cambio también se vea la segunda vez.
      void texto.offsetWidth;
      texto.classList.add("track-cambio--activo");
    }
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

  pintar(1);
  document.addEventListener("visibilitychange", alCambiarVisibilidad);
  arrancar();
  alSalir(() => {
    parar();
    document.removeEventListener("visibilitychange", alCambiarVisibilidad);
  });
}

/** Tarjeta de seguimiento decorativa (solo escritorio): repasa las 4 fases en bucle. */
function crearTarjetaSeguimiento() {
  const tarjeta = crear("div", { clase: "track", attrs: { "aria-hidden": "true" } }, [
    crear("div", { clase: "track-h" }, [crear("strong", { texto: "Botas de cuero · Pedido #6914" }), crear("span", { clase: "chip track-chip", texto: "Fase 2 de 4" })]),
    crear("div", { clase: "steps" }, [true, true, false, false].map((hecho) => crear("i", { clase: hecho ? "on" : "" }))),
    crear("p", {}, [crear("span", { clase: "track-etiqueta", texto: "Fase actual: " }), crear("span", { clase: "track-nombre", texto: NOMBRE_FASE[2] })]),
  ]);
  animarTarjeta(tarjeta);
  return tarjeta;
}

/** Beneficios con icono de línea. */
function crearBeneficios() {
  return crear(
    "ul",
    { clase: "perks" },
    BENEFICIOS.map((beneficio) => crear("li", { clase: "acceso__beneficio" }, [icono(beneficio.icono, { tam: 16 }), crear("span", { texto: beneficio.texto })])),
  );
}

/**
 * Bloque izquierdo: logotipo, titular, párrafo y pie con seguimiento y beneficios.
 * @returns {HTMLElement}
 */
function crearHero() {
  const titular = crear("h1");
  ["No", "lo", "tires,"].forEach((palabra, i) => {
    if (i > 0) titular.append(" ");
    titular.append(crear("span", { clase: "w", attrs: { style: `--i:${i}` }, texto: palabra }));
  });
  titular.append(" ", crear("em", { texto: "restáuralo." }));

  return crear("section", { clase: "hero acceso__hero", attrs: { "aria-label": "MiXanab" } }, [
    crear("div", { clase: "logo" }, [crearMarca()]),
    crear("div", { clase: "head" }, [
      titular,
      crear("p", { clase: "lead", texto: "Encuentra talleres de calzado y talabartería cerca de ti y sigue tu pedido paso a paso." }),
    ]),
    crear("div", { clase: "bottom" }, [crearTarjetaSeguimiento(), crearBeneficios()]),
  ]);
}

/** Limpia el aviso compartido por Google y el formulario. */
function limpiarAviso(aviso) {
  aviso.textContent = "";
  aviso.className = "msg";
}

/**
 * Muestra un aviso en el espacio reservado (error por defecto, éxito con `ok`).
 * @param {HTMLElement} aviso
 * @param {string} texto
 * @param {"" | "ok"} [tono]
 */
function mostrarAviso(aviso, texto, tono = "") {
  aviso.textContent = texto;
  aviso.className = tono === "ok" ? "msg ok" : "msg";
}

/**
 * Botón de Google: reutiliza el login real y muestra su error en el aviso del talón.
 * @param {HTMLElement} aviso
 * @returns {HTMLButtonElement}
 */
function crearBotonGoogle(aviso) {
  let ocupado = false;
  return /** @type {HTMLButtonElement} */ (
    crear(
      "button",
      {
        clase: "btn g acceso__google",
        attrs: { type: "button" },
        on: {
          click: async () => {
            if (ocupado) return;
            ocupado = true;
            limpiarAviso(aviso);
            try {
              await api.signInWithGoogle();
              // Con Supabase el navegador sale a Google y vuelve a la app; el simulado entra de inmediato.
              if (USAR_API_SIMULADA) await continuarTrasEntrar();
            } catch (error) {
              mostrarAviso(aviso, mensajeDeError(error, { auth_failed: "No pudimos conectar con Google. Intenta de nuevo." }));
            } finally {
              ocupado = false;
            }
          },
        },
      },
      [crearLogoGoogle(), crear("span", { texto: "Continuar con Google" })],
    )
  );
}

/**
 * Formulario del paso "correo" del talón: Google, correo con validación y estado de carga.
 * @param {HTMLButtonElement} google
 * @param {HTMLElement} aviso
 * @param {{ alEnviar: (correo: string) => void }} opciones
 * @returns {HTMLFormElement}
 */
function crearFormularioCorreo(google, aviso, { alEnviar }) {
  const previos = datosAcceso();
  const correo = /** @type {HTMLInputElement} */ (
    crear("input", {
      clase: "field",
      attrs: {
        id: "email",
        type: "email",
        name: "correo",
        inputmode: "email",
        autocomplete: "email",
        placeholder: "tu@correo.com",
        "aria-describedby": "acceso-correo-msg",
      },
    })
  );
  correo.value = previos.correo;

  const etiqueta = crear("span", { texto: "Continuar" });
  const enviar = /** @type {HTMLButtonElement} */ (
    crear("button", { clase: "btn go acceso__continuar", attrs: { type: "submit" } }, [
      etiqueta,
      crear("span", { clase: "spin", attrs: { "aria-hidden": "true" } }),
      crearFlecha(),
    ])
  );

  /** @param {string} valor */
  const esValido = (valor) => PATRON_CORREO.test(valor) && validarCorreo(valor);

  const revisar = () => {
    const valor = correo.value.trim();
    const invalido = valor !== "" && !esValido(valor);
    correo.setAttribute("aria-invalid", invalido ? "true" : "false");
    if (invalido) mostrarAviso(aviso, MENSAJE_INCOMPLETO);
    else if (aviso.textContent === MENSAJE_INCOMPLETO) limpiarAviso(aviso);
    return !invalido;
  };

  correo.addEventListener("blur", revisar);
  correo.addEventListener("input", () => {
    if (correo.getAttribute("aria-invalid") === "true") revisar();
    else if (aviso.textContent !== "") limpiarAviso(aviso);
  });

  return /** @type {HTMLFormElement} */ (
    crear(
      "form",
      {
        clase: "acceso__formulario",
        attrs: { novalidate: true },
        on: {
          submit: async (evento) => {
            evento.preventDefault();
            if (enviar.getAttribute("aria-busy") === "true") return;

            const valor = correo.value.trim().toLowerCase();
            if (valor === "") {
              correo.setAttribute("aria-invalid", "true");
              mostrarAviso(aviso, "Escribe tu correo para continuar.");
              correo.focus();
              return;
            }
            if (!revisar()) {
              correo.focus();
              return;
            }

            limpiarAviso(aviso);
            enviar.setAttribute("aria-busy", "true");
            etiqueta.textContent = "Enviando";
            try {
              await api.signInWithEmail(valor);
              guardarDatosAcceso({ correo: valor, nombre: previos.nombre });
              alEnviar(valor);
            } catch (fallo) {
              mostrarAviso(
                aviso,
                mensajeDeError(fallo, {
                  invalid_input: "Revisa tu correo e intenta de nuevo.",
                  auth_failed: "No pudimos enviar el código. Intenta de nuevo.",
                }),
              );
            } finally {
              enviar.removeAttribute("aria-busy");
              etiqueta.textContent = "Continuar";
            }
          },
        },
      },
      [
        crear("p", { clase: "stamp", texto: "Talón de entrada" }),
        crear("h2", { texto: "Bienvenido de vuelta" }),
        crear("p", { clase: "sub", texto: "Entra para ver tus pedidos y hablar con tu taller." }),
        google,
        crear("div", { clase: "or", texto: "o con tu correo" }),
        crear("label", { clase: "stamp", attrs: { for: "email" }, texto: "Correo electrónico" }),
        crear("div", { clase: "inwrap" }, [icono("correo", { tam: 18 }), correo]),
        aviso,
        enviar,
        crear("p", { clase: "foot" }, [
          "¿Primera vez aquí? ",
          enlace("/acceso/crear", { clase: "acceso__registro-enlace", texto: "Crea tu cuenta" }),
        ]),
      ],
    )
  );
}

/**
 * Talón colgante completo: correo y código viven en la misma tarjeta, sin cambiar de ruta.
 * El paso del código se arma la primera vez que hace falta para no cargar su cuenta regresiva de más.
 * @returns {HTMLElement}
 */
function crearTicket() {
  const aviso = crear("p", { clase: "msg", attrs: { id: "acceso-correo-msg", role: "status", "aria-live": "polite" } });

  /** @type {"email" | "code"} */
  let paso = "email";
  /** @type {{ nodo: HTMLElement, enfocar: () => void } | null} */
  let codigo = null;

  const panelCorreo = crear("div", { clase: "acceso__paso", attrs: { "data-paso": "email" } });
  const panelCodigo = crear("div", { clase: "acceso__paso", attrs: { "data-paso": "code", hidden: true } });
  const caja = crear("div", { clase: "acceso__pasos-caja" }, [panelCorreo, panelCodigo]);

  /**
   * Cambia de paso, anima la entrada del panel y (si toca) apunta el historial del navegador.
   * @param {"email" | "code"} destino
   * @param {string} [correo]
   * @param {{ historial?: boolean }} [opciones]
   */
  function mostrar(destino, correo = datosAcceso().correo, opciones = {}) {
    if (destino === "code" && codigo === null) {
      codigo = crearPasoCodigo({ correo, onCambiarCorreo: () => mostrar("email") });
      panelCodigo.append(codigo.nodo);
    }
    if (destino === paso) return;

    // La tarjeta conserva el alto del paso del correo: el cambio de contenido no da un salto brusco.
    if (destino === "code" && caja.style.minHeight === "") caja.style.minHeight = `${caja.offsetHeight}px`;

    paso = destino;
    panelCorreo.hidden = destino !== "email";
    panelCodigo.hidden = destino !== "code";
    const visible = destino === "email" ? panelCorreo : panelCodigo;
    visible.classList.remove("acceso__paso--entra");
    void visible.offsetWidth;
    visible.classList.add("acceso__paso--entra");
    marcarCodigoPendiente(destino === "code");

    if (opciones.historial !== false) {
      // Atrás del navegador en el paso del código vuelve al correo, no sale del acceso.
      if (destino === "code") history.pushState({ accesoPaso: "code" }, "");
      else history.replaceState(null, "");
    }
    // El foco va después del cambio para que en el celular se abra el teclado numérico.
    if (destino === "code") setTimeout(() => codigo?.enfocar(), 0);
  }

  panelCorreo.append(
    crearFormularioCorreo(crearBotonGoogle(aviso), aviso, {
      alEnviar: (correo) => {
        guardarDatosAcceso({ correo, nombre: datosAcceso().nombre });
        mostrar("code", correo);
      },
    }),
  );

  /** @param {PopStateEvent} evento */
  const alVolver = (evento) => mostrar(evento.state?.accesoPaso === "code" ? "code" : "email", undefined, { historial: false });
  window.addEventListener("popstate", alVolver);
  alSalir(() => window.removeEventListener("popstate", alVolver));

  // Al volver de "Crear cuenta" ya hay código enviado: la misma tarjeta abre el paso de verificación.
  if (codigoPendiente()) mostrar("code");

  return crear("div", { clase: "tw" }, [
    crear("div", { clase: "ticket acceso__ticket" }, [crear("span", { clase: "eyelet", attrs: { "aria-hidden": "true" } }), caja]),
  ]);
}

/** @returns {Node} */
export function renderBienvenida() {
  // Si ya hay sesión (por ejemplo, al volver de Google), se continúa sin pasar por la bienvenida.
  if (!USAR_API_SIMULADA) {
    obtenerPerfilActual()
      .then((perfil) => {
        if (perfil !== null) ir(destinoPorPerfil(perfil));
      })
      .catch(() => {});
  }

  return crearPantalla({ clase: "acceso acceso--bienvenida" }, [
    crearCostura("escritorio"),
    crearCostura("movil"),
    crear("div", { clase: "acceso__grano", attrs: { "aria-hidden": "true" } }),
    crearHero(),
    crear("section", { clase: "side", attrs: { "aria-label": "Iniciar sesión" } }, [crearTicket()]),
  ]);
}
