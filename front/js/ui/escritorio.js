// Marca <html data-escritorio> cuando la app se ve en modo PC: pantalla de 1024px o más (salvo que el
// admin fuerce la vista Android) o vista PC forzada. Así cada regla de escritorio se escribe una sola vez
// en el CSS (`html[data-escritorio] …`) en lugar de repetirla para el @media y para la vista forzada.

export const CONSULTA_ESCRITORIO = "(min-width: 1024px)";

/**
 * @param {string | undefined} vista valor de `<html data-vista>` ("pc", "movil" o sin valor)
 * @param {boolean} anchoDeEscritorio si la ventana mide 1024px o más
 * @returns {boolean}
 */
export function esEscritorio(vista, anchoDeEscritorio) {
  return vista === "pc" || (vista !== "movil" && anchoDeEscritorio);
}

/** Espera a que termine el arrastre de la ventana antes de recargar. */
const ESPERA_RECARGA = 250;

/** Permite quitar el vigilante anterior si la app vuelve a arrancar (y en las pruebas). */
let quitarVigilante = null;

/**
 * Recarga la página cuando cambia el ancho de la ventana. Reacomodar en vivo el mapa, la hoja y la lista
 * deja restos del modo anterior (Leaflet con el tamaño viejo, paneles a medio mover); una recarga deja
 * todo limpio en el modo que toca. Se ignora el alto: la barra de direcciones del celular cambia el alto
 * al desplazar sin que cambie la composición.
 * @param {() => void} recargar
 */
function vigilarAncho(recargar) {
  quitarVigilante?.();
  const ancho = window.innerWidth;
  let espera = 0;
  const alRedimensionar = () => {
    window.clearTimeout(espera);
    espera = window.setTimeout(() => {
      if (window.innerWidth !== ancho) recargar();
    }, ESPERA_RECARGA);
  };
  window.addEventListener("resize", alRedimensionar);
  quitarVigilante = () => {
    window.removeEventListener("resize", alRedimensionar);
    window.clearTimeout(espera);
    quitarVigilante = null;
  };
}

/**
 * Mantiene `data-escritorio` al día al cambiar el ancho de la ventana o la vista forzada.
 * @param {{ recargar?: () => void }} [opciones] `recargar` solo se cambia en las pruebas.
 */
export function instalarDeteccionEscritorio({ recargar = () => window.location.reload() } = {}) {
  const raiz = document.documentElement;
  const consulta = window.matchMedia?.(CONSULTA_ESCRITORIO);
  const actualizar = () => raiz.toggleAttribute("data-escritorio", esEscritorio(raiz.dataset.vista, consulta?.matches === true));
  consulta?.addEventListener?.("change", actualizar);
  new MutationObserver(actualizar).observe(raiz, { attributes: true, attributeFilter: ["data-vista"] });
  actualizar();
  vigilarAncho(recargar);
}
