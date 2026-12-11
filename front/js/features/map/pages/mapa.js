// 07 · Buscar taller (CU-02), nuevo front: mapa casi a pantalla completa con buscador y filtros flotando arriba y un
// panel abajo con el taller elegido; al tocar el asa se despliega la lista completa. En PC: lista de talleres a la
// izquierda y el mapa a la derecha; al pasar el ratón por un taller se marca su pin, sin mover el mapa (moverlo solo
// con un clic deliberado evita que un desplazamiento accidental cambie la ubicación ya elegida).
import { alSalir } from "../../../ui/ciclo.js";
import { crear, enlace } from "../../../ui/dom.js";
import { crearCargando, crearError, crearVacio } from "../../../ui/estados.js";
import { icono } from "../../../ui/iconos.js";
import { crearPantalla } from "../../../ui/layout.js";
import { mensajeDeError } from "../../../ui/mensajes.js";
import { NOMBRE_SERVICIO, buscarTalleres, crearMapaLeaflet, crearTarjetaTaller, marcarPin, obtenerUbicacion, pintarPines, quitarMapa } from "../componentes.js";

/**
 * Convierte el texto del buscador "Buscar taller o colonia" en filtro: 5 dígitos = C.P. (A1); lo demás busca en el
 * nombre o la colonia del taller (`search` del servidor).
 * @param {string} texto
 * @returns {{ search?: string, postal_code?: string }}
 */
export function filtroDeTexto(texto) {
  const limpio = texto.trim();
  if (limpio === "") return {};
  return /^\d{5}$/.test(limpio) ? { postal_code: limpio } : { search: limpio.slice(0, 100) };
}

/** @param {import("../../../router.js").Contexto} contexto */
export async function renderMapa({ consulta }) {
  const inicial = consulta.get("servicio");
  /** @type {{ servicio: import("../componentes.js").FiltroServicio, abierto: boolean, texto: string, ubicacion: { lat: number, lng: number } | null, seleccionado: string | null }} */
  const estado = {
    servicio: inicial === "repair" || inicial === "cleaning" ? inicial : "all",
    abierto: false,
    texto: consulta.get("q") ?? "",
    ubicacion: null,
    seleccionado: null,
  };

  const mapaContenedor = crear("div", { clase: "mapa__lienzo", attrs: { role: "region", "aria-label": "Mapa de talleres" } });
  const tarjeta = crear("div", { clase: "mapa__tarjeta", attrs: { "aria-live": "polite" } });
  // Lista completa de resultados: en PC va a la izquierda del mapa (escritorio.css); en móvil se abre dentro de la lámina.
  const lista = crear("div", { clase: "mapa__lista" });
  const listaMovil = crear("div", { clase: "mapa__lista", attrs: { id: "mapa-lista-movil" } });
  const desplegable = crear("div", { clase: "mapa__desplegable" }, [listaMovil]);
  const asa = /** @type {HTMLButtonElement} */ (
    crear("button", {
      clase: "mapa__asa",
      attrs: { type: "button", "aria-label": "Ver lista de talleres", "aria-expanded": "false", "aria-controls": "mapa-lista-movil" },
      on: { click: alternarLista },
    })
  );
  // «Ver lista» también abre la lámina: es el control visible; el asa sigue siendo el gesto rápido.
  const botonVerLista = /** @type {HTMLButtonElement} */ (
    crear("button", {
      clase: "boton-texto",
      texto: "Ver lista",
      attrs: { type: "button", "aria-expanded": "false", "aria-controls": "mapa-lista-movil" },
      on: { click: alternarLista },
    })
  );
  const conteoTarjeta = crear("p", { clase: "mapa__conteo" });
  const encabezado = crear("div", { clase: "mapa__encabezado-panel" }, [conteoTarjeta, botonVerLista]);
  // Todo el borde superior es zona de arrastre, no solo la manecilla.
  const borde = crear("div", { clase: "mapa__borde" }, [asa, encabezado]);
  const esEscritorio = () => document.documentElement.hasAttribute("data-escritorio");
  let listaAbierta = false;
  /** @type {{ id: number, y: number, abierta: boolean, max: number, movido: boolean } | null} */
  let arrastre = null;
  let ultimoArrastre = 0;
  const topeArrastre = () => Math.min(window.innerHeight * 0.4, 340);

  function cerrarLista() {
    listaAbierta = false;
    tarjeta.classList.remove("mapa__tarjeta--abierta", "mapa__tarjeta--arrastrando");
    desplegable.style.maxHeight = "";
    asa.setAttribute("aria-expanded", "false");
    asa.setAttribute("aria-label", "Ver lista de talleres");
    botonVerLista.setAttribute("aria-expanded", "false");
    botonVerLista.textContent = "Ver lista";
  }

  function abrirLista() {
    if (esEscritorio()) return;
    listaAbierta = true;
    tarjeta.classList.add("mapa__tarjeta--abierta");
    tarjeta.classList.remove("mapa__tarjeta--arrastrando");
    desplegable.style.maxHeight = "";
    asa.setAttribute("aria-expanded", "true");
    asa.setAttribute("aria-label", "Ocultar lista de talleres");
    botonVerLista.setAttribute("aria-expanded", "true");
    botonVerLista.textContent = "Ocultar lista";
  }

  function alternarLista() {
    if (listaAbierta) cerrarLista();
    else abrirLista();
  }

  // Escuchamos en window: con ratón el puntero sale del borde en el primer movimiento y el gesto no se perdería.
  function seguirArrastre(evento) {
    if (arrastre === null || evento.pointerId !== arrastre.id) return;
    const subida = arrastre.y - evento.clientY;
    if (Math.abs(subida) > 6) arrastre.movido = true;
    const alto = arrastre.abierta ? arrastre.max + subida : subida;
    desplegable.style.maxHeight = `${Math.max(0, Math.min(topeArrastre(), alto)).toFixed(1)}px`;
  }

  function terminarArrastre(evento, cancelado = false) {
    if (arrastre === null || evento.pointerId !== arrastre.id) return;
    const subida = arrastre.y - (evento.clientY ?? arrastre.y);
    const debeAbrir = arrastre.abierta ? subida > -36 : subida > 36;
    if (!cancelado && arrastre.movido) ultimoArrastre = performance.now();
    window.removeEventListener("pointermove", seguirArrastre);
    window.removeEventListener("pointerup", soltarArrastre);
    window.removeEventListener("pointercancel", cancelarArrastre);
    arrastre = null;
    if (debeAbrir) abrirLista();
    else cerrarLista();
  }
  function soltarArrastre(evento) {
    terminarArrastre(evento);
  }
  function cancelarArrastre(evento) {
    terminarArrastre(evento, true);
  }

  borde.addEventListener("pointerdown", (evento) => {
    if (esEscritorio() || (evento.pointerType === "mouse" && evento.button !== 0)) return;
    ultimoArrastre = 0;
    arrastre = { id: evento.pointerId, y: evento.clientY, abierta: listaAbierta, max: desplegable.getBoundingClientRect().height, movido: false };
    tarjeta.classList.add("mapa__tarjeta--arrastrando");
    if (!listaAbierta) desplegable.style.maxHeight = "0px";
    window.addEventListener("pointermove", seguirArrastre);
    window.addEventListener("pointerup", soltarArrastre);
    window.addEventListener("pointercancel", cancelarArrastre);
  });

  // Solo se ignora el click inmediato posterior a un arrastre; no se pierde el siguiente toque.
  borde.addEventListener("click", (evento) => {
    if (performance.now() - ultimoArrastre > 250) return;
    evento.preventDefault();
    evento.stopPropagation();
    ultimoArrastre = 0;
  }, true);

  /** Repinta la lámina conservando el borde, el asa y el panel desplegable. */
  function pintarContenidoTarjeta(hijos, conLista = true) {
    if (!conLista) cerrarLista();
    tarjeta.replaceChildren(...(conLista ? [borde, ...hijos, desplegable] : hijos));
  }
  alSalir(() => {
    window.removeEventListener("pointermove", seguirArrastre);
    window.removeEventListener("pointerup", soltarArrastre);
    window.removeEventListener("pointercancel", cancelarArrastre);
    cerrarLista();
  });
  /** @type {any} */
  let mapa = null;
  /** @type {any} */
  let capa = null;
  /** @type {any[]} */
  let resultados = [];

  const entrada = /** @type {HTMLInputElement} */ (
    crear("input", { attrs: { type: "search", value: estado.texto, placeholder: "Buscar en Mérida (colonia o C.P.)", "aria-label": "Colonia o código postal" } })
  );
  const buscador = crear(
    "form",
    {
      clase: "campo campo--icono buscador mapa__buscador",
      attrs: { role: "search" },
      on: {
        submit: (evento) => {
          evento.preventDefault();
          estado.texto = entrada.value;
          buscar();
        },
      },
    },
    [
      icono("buscar", { tam: 18 }),
      entrada,
      enlace(`/talleres?servicio=${estado.servicio}`, { clase: "buscador__filtros", attrs: { "aria-label": "Más filtros y lista" } }, [icono("filtro")]),
    ],
  );

  /** @type {HTMLButtonElement[]} */
  const chipsServicio = [];
  /**
   * @param {string} texto
   * @param {import("../componentes.js").FiltroServicio} valor
   */
  const chipServicio = (texto, valor) => {
    const chip = /** @type {HTMLButtonElement} */ (
      crear("button", {
        clase: "chip",
        texto,
        attrs: { type: "button", "aria-pressed": String(estado.servicio === valor) },
        on: {
          click: () => {
            estado.servicio = valor;
            for (const otro of chipsServicio) otro.setAttribute("aria-pressed", String(otro === chip));
            buscar();
          },
        },
      })
    );
    chipsServicio.push(chip);
    return chip;
  };
  const chipAbierto = crear("button", {
    clase: "chip",
    texto: "Abierto ahora",
    attrs: { type: "button", "aria-pressed": "false" },
    on: {
      click: () => {
        estado.abierto = !estado.abierto;
        chipAbierto.setAttribute("aria-pressed", String(estado.abierto));
        buscar();
      },
    },
  });

  const botonUbicacion = crear(
    "button",
    {
      clase: "boton-circular mapa__ubicar",
      attrs: { type: "button", "aria-label": "Usar mi ubicación" },
      on: {
        click: async () => {
          const ubicacion = await obtenerUbicacion({ preguntar: true });
          if (ubicacion === null) {
            pintarContenidoTarjeta([crear("p", { clase: "aviso aviso--miel", texto: "No pudimos obtener tu ubicación. Escribe tu colonia o C.P." })], false);
            entrada.focus();
            return;
          }
          estado.ubicacion = ubicacion;
          buscar();
        },
      },
    },
    [icono("navegar")],
  );

  /** Lo que tapan el buscador con filtros (arriba) y la tarjeta con la navegación (abajo). */
  function margenDelMapa() {
    // En PC el buscador y la lista están a un lado del mapa: no tapan nada.
    if (esEscritorio()) return { arriba: 0, abajo: 0 };
    const alto = window.innerHeight;
    const arriba = superior.getBoundingClientRect().bottom;
    const abajo = alto - tarjeta.getBoundingClientRect().top;
    return { arriba: Math.max(0, Math.round(arriba)), abajo: Math.max(0, Math.round(Math.min(abajo, alto / 2))) };
  }

  /** @param {any} taller */
  function pintarTarjeta(taller) {
    estado.seleccionado = taller.id;
    conteoTarjeta.textContent = resultados.length === 1 ? "1 taller cerca de ti" : `${resultados.length} talleres cerca de ti`;
    pintarContenidoTarjeta([borde, crearTarjetaTaller(taller)]);
    pintarLista();
  }

  /**
   * Filas de resultados para la lista de PC y para la de la lámina móvil.
   * @param {{ alPasar?: (t: any) => void, alTocar?: () => void }} [eventos]
   */
  function contenidoDeLista(eventos = {}) {
    const conteo = resultados.length === 1 ? "1 taller" : `${resultados.length} talleres`;
    return [
      crear("p", { clase: "mapa__conteo", texto: conteo }),
      crear(
        "ul",
        { clase: "lista" },
        resultados.map((t) => {
          const fila = crear("li", { clase: t.id === estado.seleccionado ? "mapa__fila mapa__fila--elegida" : "mapa__fila" }, [crearTarjetaTaller(t)]);
          if (eventos.alPasar) fila.addEventListener("mouseenter", () => eventos.alPasar?.(t));
          if (eventos.alTocar) fila.addEventListener("click", eventos.alTocar);
          return fila;
        }),
      ),
    ];
  }

  /**
   * Marca el pin del taller al pasar el ratón por su ficha. No mueve el mapa ni cambia la ficha: así un
   * desplazamiento accidental por la lista no altera la ubicación que la persona ya había encontrado.
   * @param {any} taller
   */
  function resaltarPin(taller) {
    marcarPin(mapaContenedor, String(taller.id));
  }

  /** Al salir de la lista con el ratón, vuelve a marcar el taller elegido (no el último que se rozó). */
  function restaurarPin() {
    marcarPin(mapaContenedor, estado.seleccionado === null ? null : String(estado.seleccionado));
  }

  // Salir de la lista (aunque sea hacia el mapa) devuelve la marca al taller elegido, sin mover la vista.
  lista.addEventListener("mouseleave", restaurarPin);

  /** Lista de PC con hover sobre los pines; en móvil se sobreescribe la que queda dentro de la lámina. */
  function pintarLista() {
    lista.replaceChildren(...contenidoDeLista({ alPasar: resaltarPin }));
    listaMovil.replaceChildren(...contenidoDeLista({ alTocar: cerrarLista }));
  }

  /** @param {any} taller */
  function elegir(taller) {
    if (!esEscritorio()) cerrarLista();
    pintarTarjeta(taller);
    if (mapa) {
      // Solo se repintan los pines para marcar el elegido; la vista no salta, solo se desliza hacia él.
      capa?.remove();
      capa = pintarPines(mapa, resultados, { ubicacion: estado.ubicacion, alElegir: elegir, seleccionado: taller.id, ajustar: false });
      mapa.panTo([taller.lat, taller.lng]);
    }
  }

  async function buscar() {
    pintarContenidoTarjeta([crearCargando("Buscando talleres…")], false);
    lista.replaceChildren(crearCargando("Buscando talleres…"));
    try {
      resultados = await buscarTalleres({
        service: estado.servicio,
        orden: "cercanos",
        ...(estado.ubicacion ?? {}),
        ...filtroDeTexto(estado.texto),
        ...(estado.abierto ? { open_now: true } : {}),
      });
    } catch (error) {
      const texto = mensajeDeError(error, { invalid_input: "Revisa la colonia o el código postal." });
      pintarContenidoTarjeta([crearError(texto, buscar)], false);
      lista.replaceChildren(crearError(texto, buscar));
      return;
    }
    // Si la persona ya salió de Buscar, el mapa se quitó: pintar pines en él da error en Leaflet (_initIcon).
    if (!mapaContenedor.isConnected) return;
    capa?.remove();
    capa = null;
    if (resultados.length === 0) {
      // A2: aviso sin resultados.
      pintarContenidoTarjeta([crearVacio("Prueba con otra colonia o quita algún filtro.", null, { titulo: "Sin talleres con esos filtros" })], false);
      lista.replaceChildren(crearVacio("Prueba con otra colonia o quita algún filtro.", null, { titulo: "Sin talleres con esos filtros" }));
      return;
    }
    // Primero la tarjeta, para medir cuánto tapa antes de encuadrar los pines.
    const elegido = resultados.find((t) => t.id === estado.seleccionado) ?? resultados[0];
    pintarTarjeta(elegido);
    if (mapa) capa = pintarPines(mapa, resultados, { ubicacion: estado.ubicacion, alElegir: elegir, seleccionado: elegido.id, margen: margenDelMapa() });
  }

  const superior = crear("div", { clase: "mapa__superior" }, [
    buscador,
    crear("div", { clase: "chips", attrs: { role: "group", "aria-label": "Filtros" } }, [
      chipServicio("Todos", "all"),
      chipServicio(NOMBRE_SERVICIO.repair, "repair"),
      chipServicio(NOMBRE_SERVICIO.cleaning, "cleaning"),
      chipAbierto,
    ]),
  ]);

  const pantalla = crearPantalla({ rol: "client", activa: "mapa", clase: "mapa" }, [
    crear("h1", { clase: "oculto-visual", texto: "Mapa de talleres" }),
    mapaContenedor,
    crear("div", { clase: "mapa__lateral" }, [superior, lista]),
    botonUbicacion,
    tarjeta,
  ]);

  setTimeout(async () => {
    // Al navegar rápido la pantalla puede haberse ido antes de crear el mapa.
    if (!mapaContenedor.isConnected) return;
    mapa = crearMapaLeaflet(mapaContenedor);
    if (mapa === null) mapaContenedor.replaceChildren(crear("p", { clase: "estado-error", texto: "No se pudo cargar el mapa. Usa la lista de talleres." }));
    else alSalir(() => quitarMapa(mapa));
    estado.ubicacion = await obtenerUbicacion();
    if (mapaContenedor.isConnected) buscar();
  }, 0);

  return pantalla;
}
