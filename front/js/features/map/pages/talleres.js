// 08 · Talleres por categoría (CU-02): lista según el servicio elegido, con orden por más cercanos,
// mejor valorados o precio. Los filtros avanzados viven en Buscar (mapa.js).
import { crear } from "../../../ui/dom.js";
import { cargarEn, crearVacio } from "../../../ui/estados.js";
import { crearPantalla } from "../../../ui/layout.js";
import { NOMBRE_SERVICIO, buscarTalleres, crearTarjetaTaller, obtenerUbicacion } from "../componentes.js";
import { filtroDeTexto } from "./mapa.js";

/** @typedef {import("../componentes.js").Orden} Orden */

/** @param {import("../../../router.js").Contexto} contexto */
export async function renderTalleres({ consulta }) {
  const servicioInicial = consulta.get("servicio");
  const servicio = /** @type {import("../componentes.js").FiltroServicio} */ (servicioInicial === "repair" || servicioInicial === "cleaning" ? servicioInicial : "all");
  const textoInicial = consulta.get("q") ?? "";
  /** @type {{ orden: Orden, ubicacion: { lat: number, lng: number } | null }} */
  const estado = { orden: "cercanos", ubicacion: null };

  const lista = crear("div", { attrs: { "aria-live": "polite" } });

  /** @type {HTMLButtonElement[]} */
  const chipsOrden = [];
  /**
   * @param {string} texto
   * @param {Orden} valor
   */
  const chipOrden = (texto, valor) => {
    const chip = /** @type {HTMLButtonElement} */ (
      crear("button", {
        clase: "chip",
        texto,
        attrs: { type: "button", "aria-pressed": String(estado.orden === valor) },
        on: {
          click: async () => {
            estado.orden = valor;
            for (const otro of chipsOrden) otro.setAttribute("aria-pressed", String(otro === chip));
            if (valor === "cercanos" && estado.ubicacion === null) estado.ubicacion = await obtenerUbicacion({ preguntar: true });
            buscar();
          },
        },
      })
    );
    chipsOrden.push(chip);
    return chip;
  };

  function buscar() {
    return cargarEn(
      lista,
      () =>
        buscarTalleres({
          service: servicio,
          orden: estado.orden,
          ...(estado.ubicacion ?? {}),
          ...filtroDeTexto(textoInicial),
        }),
      (talleres) =>
        talleres.length === 0
          ? crearVacio("Prueba desde Buscar con otra colonia o servicio.", null, { titulo: "Sin talleres para esta categoría" })
          : [
              crear("p", { clase: "talleres__conteo", attrs: { role: "status" }, texto: talleres.length === 1 ? "1 taller encontrado" : `${talleres.length} talleres encontrados` }),
              crear(
                "ul",
                { clase: "lista" },
                talleres.map((t) => crear("li", {}, [crearTarjetaTaller(t)])),
              ),
            ],
      { invalid_input: "Revisa la búsqueda e inténtalo de nuevo." },
    );
  }

  const titulo = servicio === "all" ? (textoInicial ? `“${textoInicial}”` : "Talleres") : NOMBRE_SERVICIO[servicio];
  const pantalla = crearPantalla({ rol: "client", activa: "mapa", titulo, volver: "/principal", clase: "talleres" }, [
    crear("div", { clase: "chips", attrs: { role: "group", "aria-label": "Ordenar por" } }, [
      chipOrden("Más cercanos", "cercanos"),
      chipOrden("Mejor valorados", "valorados"),
      chipOrden("Precio", "precio"),
    ]),
    lista,
  ]);

  obtenerUbicacion().then((ubicacion) => {
    estado.ubicacion = ubicacion;
    buscar();
  });
  return pantalla;
}
