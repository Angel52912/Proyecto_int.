// 07 · Buscar taller (CU-02), nuevo front: mapa casi a pantalla completa con buscador y filtros flotando arriba y un
// panel abajo con el taller elegido; al tocar el asa se despliega la lista completa. En PC: lista de talleres a la
// izquierda y el mapa a la derecha. Pasar el ratón por un taller solo marca su pin, sin mover el mapa. Tocar una ficha
// o un pin elige ese taller y centra la vista; si ya estaba elegido, el toque abre su perfil. Así un desplazamiento
// accidental no cambia la ubicación y abrir un taller siempre es una acción deliberada.
import { alSalir } from "../../../ui/ciclo.js";
import { crear, ir } from "../../../ui/dom.js";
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

/**
 * Filtros avanzados del panel de Buscar → parámetros de `searchWorkshops`. La distancia solo se aplica cuando
 * hay ubicación: sin ella el servidor no puede medirla y el aviso del panel lo explica.
 * @param {{ minRating: number | null, maxPrice: number | null, maxDistance: number | null, ubicacion: { lat: number, lng: number } | null }} filtros
 * @returns {{ min_rating?: number, max_price?: number, max_distance_km?: number }}
 */
export function filtrosAvanzados({ minRating, maxPrice, maxDistance, ubicacion }) {
  return {
    ...(minRating !== null ? { min_rating: minRating } : {}),
    ...(maxPrice !== null ? { max_price: maxPrice } : {}),
    ...(maxDistance !== null && ubicacion !== null ? { max_distance_km: maxDistance } : {}),
  };
}

/**
 * @param {string} etiqueta
 * @param {Node} control
 */
const campo = (etiqueta, control) => crear("label", { clase: "campo" }, [crear("span", { texto: etiqueta }), control]);

/** @param {import("../../../router.js").Contexto} contexto */
export async function renderMapa({ consulta }) {
  const inicial = consulta.get("servicio");
  /** @type {{ servicio: import("../componentes.js").FiltroServicio, abierto: boolean, texto: string, ubicacion: { lat: number, lng: number } | null, seleccionado: string | null, minRating: number | null, maxPrice: number | null, maxDistance: number | null }} */
  const estado = {
    servicio: inicial === "repair" || inicial === "cleaning" ? inicial : "all",
    abierto: false,
    texto: consulta.get("q") ?? "",
    ubicacion: null,
    seleccionado: null,
    minRating: null,
    maxPrice: null,
    maxDistance: null,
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
  /** La hoja puede subir hasta cerca de la parte superior para ver varios talleres a la vez. */
  const topeArrastre = () => {
    const fijo = tarjeta.getBoundingClientRect().height - desplegable.getBoundingClientRect().height;
    const maxTotal = window.innerHeight - 118;
    return Math.max(0, maxTotal - fijo);
  };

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
    const max = topeArrastre();
    const altoLista = Math.min(max, Math.max(220, Math.round(window.innerHeight * 0.42)));
    listaAbierta = true;
    tarjeta.classList.add("mapa__tarjeta--abierta");
    tarjeta.classList.remove("mapa__tarjeta--arrastrando");
    desplegable.style.maxHeight = `${altoLista.toFixed(1)}px`;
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
    const movido = arrastre.movido;
    const abiertaAntes = arrastre.abierta;
    if (!cancelado && movido) ultimoArrastre = performance.now();
    window.removeEventListener("pointermove", seguirArrastre);
    window.removeEventListener("pointerup", soltarArrastre);
    window.removeEventListener("pointercancel", cancelarArrastre);
    arrastre = null;
    if (debeAbrir) {
      if (movido && abiertaAntes) {
        // Ya quedó a la altura que la persona eligió al arrastrar.
        listaAbierta = true;
        tarjeta.classList.add("mapa__tarjeta--abierta");
        tarjeta.classList.remove("mapa__tarjeta--arrastrando");
        const max = topeArrastre();
        const actual = Math.max(120, Math.min(max, parseFloat(desplegable.style.maxHeight) || 0));
        desplegable.style.maxHeight = `${actual.toFixed(1)}px`;
        asa.setAttribute("aria-expanded", "true");
        asa.setAttribute("aria-label", "Ocultar lista de talleres");
        botonVerLista.setAttribute("aria-expanded", "true");
        botonVerLista.textContent = "Ocultar lista";
      } else {
        abrirLista();
      }
    } else {
      cerrarLista();
    }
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
  /** Repinta la lámina conservando el borde, el asa y el panel desplegable. */
  function pintarContenidoTarjeta(hijos, conLista = true) {
    if (!conLista) cerrarLista();
    const scrollTarjeta = tarjeta.scrollTop;
    tarjeta.replaceChildren(...(conLista ? [borde, ...hijos, desplegable] : hijos));
    if (conLista) {
      tarjeta.scrollTop = scrollTarjeta;
      requestAnimationFrame(() => {
        tarjeta.scrollTop = scrollTarjeta;
      });
    }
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
    crear("input", {
      attrs: { type: "search", value: estado.texto, placeholder: "Buscar en Mérida (colonia o C.P.)", "aria-label": "Colonia o código postal" },
      on: { input: () => programarTexto() },
    })
  );
  // Filtros avanzados: viven en el panel que abre el embudo; la barra conserva servicio, lugar y "Abierto ahora".
  const selectCalificacion = /** @type {HTMLSelectElement} */ (
    crear("select", { attrs: { name: "min_rating" } }, [
      crear("option", { texto: "Cualquiera", attrs: { value: "" } }),
      crear("option", { texto: "4 o más", attrs: { value: "4" } }),
      crear("option", { texto: "3 o más", attrs: { value: "3" } }),
    ])
  );
  const entradaPrecio = /** @type {HTMLInputElement} */ (
    crear("input", { attrs: { name: "max_price", type: "number", min: "1", step: "1", inputmode: "numeric", placeholder: "Ej. 500" } })
  );
  const selectDistancia = /** @type {HTMLSelectElement} */ (
    crear("select", { attrs: { name: "max_distance_km" } }, [
      crear("option", { texto: "Cualquiera", attrs: { value: "" } }),
      crear("option", { texto: "Hasta 2 km", attrs: { value: "2" } }),
      crear("option", { texto: "Hasta 5 km", attrs: { value: "5" } }),
      crear("option", { texto: "Hasta 10 km", attrs: { value: "10" } }),
    ])
  );
  const avisoPrecio = crear("p", { clase: "texto-secundario", texto: "Se muestran talleres con precio inicial igual o menor." });
  const avisoDistancia = crear("p", { clase: "texto-secundario", texto: "La distancia necesita tu ubicación." });
  const puntoFiltros = crear("span", { clase: "punto-aviso", attrs: { hidden: true, "aria-hidden": "true" } });
  const botonFiltros = /** @type {HTMLButtonElement} */ (
    crear(
      "button",
      {
        clase: "buscador__filtros",
        attrs: { type: "button", "aria-label": "Filtros avanzados", "aria-expanded": "false", "aria-controls": "filtros-mapa" },
        on: { click: () => (abierto ? cerrarFiltros() : abrirFiltros()) },
      },
      [icono("filtro"), puntoFiltros],
    )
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
    [icono("buscar", { tam: 18 }), entrada, botonFiltros],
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

  // Panel de filtros avanzados: hoja inferior en móvil y, en PC, un panel a la derecha de la lista que se
  // abre sobre el mapa para no tapar las fichas. Los cambios se aplican solos (con una pausa corta al
  // escribir) para no tener que confirmar con un botón.
  let abierto = false;
  /** @type {{ overflow: string, padding: string } | null} */
  let restaurarScroll = null;
  /** Esperas mientras se escribe: una búsqueda por pausa, no una por cada tecla. */
  let temporizadorPrecio = 0;
  let temporizadorTexto = 0;

  function alTeclar(evento) {
    if (evento.key === "Escape") cerrarFiltros();
  }

  /** Margen que el panel deja respecto al borde de la ventana. */
  const MARGEN_PANEL = 12;

  /** En PC el panel sale del borde derecho de la lista, a la altura del embudo, y se abre sobre el mapa. */
  function posicionarPanel() {
    if (!esEscritorio()) {
      // En móvil la hoja se pega abajo: sin posiciones en línea que estorben al cambiar de tamaño.
      panel.style.top = "";
      panel.style.left = "";
      panel.style.right = "";
      panel.style.maxHeight = "";
      return;
    }
    const barra = superior.getBoundingClientRect();
    const disparador = botonFiltros.getBoundingClientRect();
    const ancho = panel.offsetWidth || 380;
    // Pegado al borde de la lista y, si no cupiera, se corre hacia la izquierda sin salirse de la pantalla.
    const izquierda = Math.min(barra.right + 2, window.innerWidth - ancho - MARGEN_PANEL);
    // Nace justo bajo el embudo (no al pie de los chips) para que se sienta parte del botón.
    const arriba = Math.round(disparador.bottom + 8);
    panel.style.top = `${arriba}px`;
    panel.style.left = `${Math.max(MARGEN_PANEL, Math.round(izquierda))}px`;
    panel.style.right = "auto";
    // Nunca más alto que el hueco que queda bajo la barra (ventanas bajas o vista PC forzada).
    const alto = Math.min(window.innerHeight * 0.7, window.innerHeight - arriba - MARGEN_PANEL);
    panel.style.maxHeight = `${Math.max(160, Math.round(alto))}px`;
  }

  function abrirFiltros() {
    abierto = true;
    // Se posiciona antes de mostrarlo: si no, asoma un instante en otra esquina antes de saltar al mapa.
    posicionarPanel();
    pantalla.classList.add("mapa--filtros-abiertos");
    botonFiltros.setAttribute("aria-expanded", "true");
    panel.setAttribute("aria-hidden", "false");
    document.addEventListener("keydown", alTeclar);
    window.addEventListener("resize", posicionarPanel);
    // En PC la pantalla no se desplaza; solo en móvil se bloquea el fondo bajo la hoja.
    if (!esEscritorio()) {
      // Al ocultar la barra de desplazamiento se compensa su ancho para que el mapa no se desplace.
      const hueco = window.innerWidth - document.documentElement.clientWidth;
      restaurarScroll = { overflow: document.body.style.overflow, padding: document.body.style.paddingRight };
      document.body.style.overflow = "hidden";
      if (hueco > 0) document.body.style.paddingRight = `${hueco}px`;
    }
    requestAnimationFrame(() => selectCalificacion.focus({ preventScroll: true }));
  }

  /** @param {boolean} [devolverFoco] */
  function cerrarFiltros(devolverFoco = true) {
    if (!abierto) return;
    abierto = false;
    // Si quedaba una espera del precio, se deja terminar: así lo escrito no se pierde al cerrar.
    pantalla.classList.remove("mapa--filtros-abiertos");
    botonFiltros.setAttribute("aria-expanded", "false");
    panel.setAttribute("aria-hidden", "true");
    document.removeEventListener("keydown", alTeclar);
    window.removeEventListener("resize", posicionarPanel);
    // No se borran `top`/`left`: hacerlo durante el fundido de salida lo hacía saltar a la esquina.
    if (restaurarScroll) {
      document.body.style.overflow = restaurarScroll.overflow;
      document.body.style.paddingRight = restaurarScroll.padding;
      restaurarScroll = null;
    }
    if (devolverFoco && pantalla.isConnected) botonFiltros.focus();
  }

  /** Punto en el embudo cuando hay filtros avanzados aplicados (el servicio y el lugar no cuentan). */
  function actualizarPunto() {
    puntoFiltros.hidden = estado.minRating === null && estado.maxPrice === null && estado.maxDistance === null;
  }

  /** Lee el panel y busca sin cerrarlo: así se pueden seguir ajustando los filtros. */
  function aplicarFiltros() {
    estado.minRating = selectCalificacion.value === "" ? null : Number(selectCalificacion.value);
    const precio = Number(entradaPrecio.value);
    estado.maxPrice = Number.isFinite(precio) && precio > 0 ? precio : null;
    estado.maxDistance = selectDistancia.value === "" ? null : Number(selectDistancia.value);
    actualizarPunto();
    buscar();
  }

  /** El precio se aplica cuando la persona deja de escribir un momento. */
  function programarPrecio() {
    window.clearTimeout(temporizadorPrecio);
    temporizadorPrecio = window.setTimeout(aplicarFiltros, 400);
  }

  /** La colonia o el C.P. también se busca mientras se escribe, con una pausa más larga. */
  function programarTexto() {
    window.clearTimeout(temporizadorTexto);
    temporizadorTexto = window.setTimeout(() => {
      if (entrada.value === estado.texto) return;
      estado.texto = entrada.value;
      buscar();
    }, 500);
  }

  // «Limpiar» borra solo los filtros avanzados; servicio, lugar y «Abierto ahora» viven en la barra.
  function limpiarFiltros() {
    window.clearTimeout(temporizadorPrecio);
    selectCalificacion.value = "";
    entradaPrecio.value = "";
    selectDistancia.value = "";
    estado.minRating = null;
    estado.maxPrice = null;
    estado.maxDistance = null;
    actualizarPunto();
    buscar();
  }

  const panel = crear(
    "form",
    {
      clase: "tarjeta filtros mapa__filtros",
      attrs: { id: "filtros-mapa", "aria-label": "Filtros avanzados", "aria-hidden": "true" },
      on: {
        submit: (evento) => {
          evento.preventDefault();
          window.clearTimeout(temporizadorPrecio);
          aplicarFiltros();
        },
        // El precio espera a que se deje de escribir; los selectores se aplican al cambiar.
        input: (evento) => {
          if (evento.target === entradaPrecio) programarPrecio();
        },
        change: () => {
          // Al cambiar un selector (o salir del precio) se aplica ya; no hace falta esperar la pausa.
          window.clearTimeout(temporizadorPrecio);
          aplicarFiltros();
        },
      },
    },
    [
      crear("div", { clase: "mapa__filtros-encabezado" }, [
        crear("h2", { clase: "mapa__filtros-titulo", texto: "Filtros" }),
        crear("button", { clase: "boton-circular", attrs: { type: "button", "aria-label": "Cerrar filtros" }, on: { click: () => cerrarFiltros() } }, [icono("cerrar")]),
      ]),
      crear("div", { clase: "filtros__fila" }, [campo("Calificación", selectCalificacion), campo("Precio máximo", entradaPrecio)]),
      avisoPrecio,
      campo("Distancia", selectDistancia),
      avisoDistancia,
      crear("p", { clase: "texto-secundario", texto: "Los filtros se aplican al instante." }),
      crear("div", { clase: "mapa__filtros-acciones" }, [
        crear("button", { clase: "boton boton--secundario", texto: "Limpiar filtros", attrs: { type: "button" }, on: { click: limpiarFiltros } }),
      ]),
    ],
  );
  const fondo = crear("div", { clase: "mapa__fondo", attrs: { "aria-hidden": "true" }, on: { click: () => cerrarFiltros() } });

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

  /** Marca el taller elegido en las listas sin reconstruirlas (conserva el scroll). */
  function marcarSeleccionado() {
    for (const nodo of [...lista.querySelectorAll(".mapa__fila"), ...listaMovil.querySelectorAll(".mapa__fila")]) {
      nodo.classList.toggle("mapa__fila--elegida", nodo.getAttribute("data-taller-id") === estado.seleccionado);
    }
  }

  /** @param {any} taller */
  function pintarTarjeta(taller) {
    estado.seleccionado = taller.id;
    conteoTarjeta.textContent = resultados.length === 1 ? "1 taller cerca de ti" : `${resultados.length} talleres cerca de ti`;
    pintarContenidoTarjeta([borde, crearTarjetaTaller(taller)]);
    marcarSeleccionado();
  }

  /**
   * Filas de resultados para la lista de PC y para la de la lámina móvil.
   * @param {{ alPasar?: (t: any) => void, alTocar?: (t: any, evento: MouseEvent) => void }} [eventos]
   */
  function contenidoDeLista(eventos = {}) {
    const conteo = resultados.length === 1 ? "1 taller" : `${resultados.length} talleres`;
    return [
      crear("p", { clase: "mapa__conteo", texto: conteo }),
      crear(
        "ul",
        { clase: "lista" },
        resultados.map((t) => {
          const fila = crear(
            "li",
            { clase: t.id === estado.seleccionado ? "mapa__fila mapa__fila--elegida" : "mapa__fila", attrs: { "data-taller-id": t.id } },
            [crearTarjetaTaller(t)],
          );
          if (eventos.alPasar) fila.addEventListener("mouseenter", () => eventos.alPasar?.(t));
          if (eventos.alTocar) fila.addEventListener("click", (evento) => eventos.alTocar?.(t, evento));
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

  /**
   * Elige un taller y centra el mapa en ?l, sin abrir su perfil.
   * La actualizaci?n de la tarjeta es opcional para no mover la l?mina/lista cuando la selecci?n
   * viene desde la propia lista (procesos independientes).
   * @param {any} taller
   * @param {{ actualizarTarjeta?: boolean }} [opciones]
   */
  function elegir(taller, { actualizarTarjeta = true } = {}) {
    estado.seleccionado = taller.id;
    if (actualizarTarjeta) {
      pintarTarjeta(taller);
    } else {
      // Solo marca la selecci?n en la lista; no toca la estructura DOM de la l?mina para conservar el scroll.
      marcarSeleccionado();
    }
    if (mapa) {
      // Solo se repintan los pines para marcar el elegido; la vista no salta, solo se desliza hacia ?l.
      capa?.remove();
      capa = pintarPines(mapa, resultados, { ubicacion: estado.ubicacion, alElegir: alTocarPin, seleccionado: taller.id, ajustar: false });
      mapa.panTo([taller.lat, taller.lng]);
    }
  }

  /** Toque en un pin: si ya estaba elegido abre su perfil; si no, lo elige y muestra su ficha. */
  function alTocarPin(taller) {
    if (estado.seleccionado === taller.id) {
      ir(`/taller/${taller.id}`);
      return;
    }
    elegir(taller);
  }

  /**
   * Toque en una ficha: el primero la elige y centra el mapa; si ya estaba elegida, el enlace abre su perfil.
   * No repinta la tarjeta/l?mina para que la lista no pierda su posici?n en m?vil.
   * @param {any} taller
   * @param {MouseEvent} evento
   */
  function alTocarFicha(taller, evento) {
    if (estado.seleccionado === taller.id) return;
    evento.preventDefault();
    elegir(taller, { actualizarTarjeta: false });
  }

  /** Ambas listas comparten hover y toque; conserva la posici?n de desplazamiento al repintar. */
  function pintarLista() {
    const scrollTarjeta = tarjeta.scrollTop;
    const scrollLista = lista.scrollTop;
    const scrollMovil = listaMovil.scrollTop;
    const scrollDesplegable = desplegable.scrollTop;
    const eventos = { alPasar: resaltarPin, alTocar: alTocarFicha };
    lista.replaceChildren(...contenidoDeLista(eventos));
    listaMovil.replaceChildren(...contenidoDeLista(eventos));
    tarjeta.scrollTop = scrollTarjeta;
    lista.scrollTop = scrollLista;
    listaMovil.scrollTop = scrollMovil;
    desplegable.scrollTop = scrollDesplegable;
    requestAnimationFrame(() => {
      tarjeta.scrollTop = scrollTarjeta;
      lista.scrollTop = scrollLista;
      listaMovil.scrollTop = scrollMovil;
      desplegable.scrollTop = scrollDesplegable;
    });
  }

  /** Descarta respuestas viejas cuando se escribe rápido (solo pinta la última búsqueda). */
  let turnoBusqueda = 0;

  async function buscar() {
    const turno = ++turnoBusqueda;
    avisoDistancia.hidden = estado.ubicacion !== null;
    pintarContenidoTarjeta([crearCargando("Buscando talleres…")], false);
    lista.replaceChildren(crearCargando("Buscando talleres…"));
    try {
      const encontrados = await buscarTalleres({
        service: estado.servicio,
        orden: "cercanos",
        ...(estado.ubicacion ?? {}),
        ...filtroDeTexto(estado.texto),
        ...(estado.abierto ? { open_now: true } : {}),
        ...filtrosAvanzados({ minRating: estado.minRating, maxPrice: estado.maxPrice, maxDistance: estado.maxDistance, ubicacion: estado.ubicacion }),
      });
      if (turno !== turnoBusqueda) return;
      resultados = encontrados;
    } catch (error) {
      if (turno !== turnoBusqueda) return;
      const texto = mensajeDeError(error, { invalid_input: "Revisa la colonia o el código postal." });
      pintarContenidoTarjeta([crearError(texto, buscar)], false);
      lista.replaceChildren(crearError(texto, buscar));
      return;
    }
    // Si la persona ya salió de Buscar, el mapa se quitó: pintar pines en él da error en Leaflet (_initIcon).
    if (!mapaContenedor.isConnected || turno !== turnoBusqueda) return;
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
    pintarLista();
    pintarTarjeta(elegido);
    if (mapa) capa = pintarPines(mapa, resultados, { ubicacion: estado.ubicacion, alElegir: alTocarPin, seleccionado: elegido.id, margen: margenDelMapa() });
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

  /** Ajusta el mapa cuando cambia el tamaño del panel lateral. */
  const ajustarMapa = () => requestAnimationFrame(() => mapa?.invalidateSize?.());

  /** @type {HTMLElement | null} */
  let raizMapa = null;
  const asaLateral = /** @type {HTMLButtonElement} */ (
    crear("button", {
      clase: "mapa__asa-lateral",
      attrs: { type: "button", "aria-label": "Ajustar panel de talleres", title: "Arrastra para ajustar el panel" },
    })
  );
  const bordeLateral = crear("div", { clase: "mapa__borde-lateral" }, [asaLateral]);
  const lateral = crear("div", { clase: "mapa__lateral" }, [superior, lista, bordeLateral]);

  /** @type {{ id: number, x: number, ancho: number, movido: boolean } | null} */
  let arrastreLateral = null;
  let ultimoArrastreLateral = 0;

  const limitesLateral = () => {
    const ancho = raizMapa?.querySelector(".pantalla__cuerpo")?.clientWidth ?? window.innerWidth;
    return { min: 0, max: Math.max(280, Math.round(ancho * 0.72)), normal: 400 };
  };

  /** @param {number} ancho */
  function aplicarAnchoLateral(ancho) {
    if (!raizMapa) return;
    const { min, max } = limitesLateral();
    const siguiente = Math.max(min, Math.min(max, ancho));
    raizMapa.style.setProperty("--mapa-lateral-ancho", `${Math.round(siguiente)}px`);
    raizMapa.classList.toggle("mapa--panel-oculto", siguiente < 120);
    raizMapa.classList.toggle("mapa--panel-ampliado", siguiente > max - 40);
  }

  function seguirArrastreLateral(evento) {
    if (arrastreLateral === null || evento.pointerId !== arrastreLateral.id) return;
    const delta = evento.clientX - arrastreLateral.x;
    if (Math.abs(delta) > 4) arrastreLateral.movido = true;
    aplicarAnchoLateral(arrastreLateral.ancho + delta);
  }

  function terminarArrastreLateral(evento) {
    if (arrastreLateral === null || evento.pointerId !== arrastreLateral.id) return;
    const { min, max, normal } = limitesLateral();
    const delta = (evento.clientX ?? arrastreLateral.x) - arrastreLateral.x;
    const anchoActual = parseFloat(raizMapa?.style.getPropertyValue("--mapa-lateral-ancho") || "") || arrastreLateral.ancho + delta;
    if (arrastreLateral.movido) ultimoArrastreLateral = performance.now();
    window.removeEventListener("pointermove", seguirArrastreLateral);
    window.removeEventListener("pointerup", terminarArrastreLateral);
    window.removeEventListener("pointercancel", terminarArrastreLateral);
    raizMapa?.classList.remove("mapa--lateral-arrastrando");
    arrastreLateral = null;

    // Ajuste suave: cerca de bordes se encaja a oculto, normal o ampliado.
    let destino = anchoActual;
    if (anchoActual < 140) destino = min;
    else if (Math.abs(anchoActual - normal) < 28) destino = normal;
    else if (anchoActual > max - 56) destino = max;
    aplicarAnchoLateral(destino);
    ajustarMapa();
  }

  bordeLateral.addEventListener("pointerdown", (evento) => {
    if (!esEscritorio() || (evento.pointerType === "mouse" && evento.button !== 0)) return;
    ultimoArrastreLateral = 0;
    const ancho = lateral.getBoundingClientRect().width;
    arrastreLateral = { id: evento.pointerId, x: evento.clientX, ancho, movido: false };
    raizMapa?.classList.remove("mapa--panel-ampliado", "mapa--panel-oculto");
    raizMapa?.classList.add("mapa--lateral-arrastrando");
    raizMapa?.style.setProperty("--mapa-lateral-ancho", `${Math.round(ancho)}px`);
    window.addEventListener("pointermove", seguirArrastreLateral);
    window.addEventListener("pointerup", terminarArrastreLateral);
    window.addEventListener("pointercancel", terminarArrastreLateral);
  });

  // Toque sin arrastre: alterna entre normal y oculto.
  bordeLateral.addEventListener("click", (evento) => {
    if (performance.now() - ultimoArrastreLateral <= 250) {
      evento.preventDefault();
      evento.stopPropagation();
      ultimoArrastreLateral = 0;
      return;
    }
    if (!esEscritorio() || !raizMapa) return;
    const oculto = raizMapa.classList.contains("mapa--panel-oculto");
    raizMapa.classList.remove("mapa--panel-ampliado");
    aplicarAnchoLateral(oculto ? limitesLateral().normal : 0);
    ajustarMapa();
  });

  alSalir(() => {
    window.removeEventListener("pointermove", seguirArrastreLateral);
    window.removeEventListener("pointerup", terminarArrastreLateral);
    window.removeEventListener("pointercancel", terminarArrastreLateral);
  });

  const pantalla = crearPantalla({ rol: "client", activa: "mapa", clase: "mapa" }, [
    crear("h1", { clase: "oculto-visual", texto: "Mapa de talleres" }),
    mapaContenedor,
    lateral,
    botonUbicacion,
    tarjeta,
  ]);
  raizMapa = pantalla;
  // El fondo y el panel se cuelgan de la pantalla (no del cuerpo, que conserva un transform de animación).
  pantalla.append(fondo, panel);
  alSalir(() => {
    window.clearTimeout(temporizadorPrecio);
    window.clearTimeout(temporizadorTexto);
    cerrarFiltros(false);
  });

  setTimeout(async () => {
    // Al navegar rápido la pantalla puede haberse ido antes de crear el mapa.
    if (!mapaContenedor.isConnected) return;
    mapa = crearMapaLeaflet(mapaContenedor);
    if (mapa === null) mapaContenedor.replaceChildren(crear("p", { clase: "estado-error", texto: "No se pudo cargar el mapa. Usa la lista de talleres." }));
    else alSalir(() => quitarMapa(mapa));
    // Cambiar de modo (celular ↔ PC) mueve el contenedor de sitio: se redibuja al terminar el reflujo.
    // Si el panel de filtros estaba abierto, se recoloca: en celular vuelve a ser hoja inferior.
    const observadorModo = new MutationObserver(() => requestAnimationFrame(() => {
      mapa?.invalidateSize();
      if (abierto) posicionarPanel();
    }));
    observadorModo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-escritorio", "data-vista"] });
    alSalir(() => observadorModo.disconnect());
    estado.ubicacion = await obtenerUbicacion();
    if (mapaContenedor.isConnected) buscar();
  }, 0);

  return pantalla;
}
