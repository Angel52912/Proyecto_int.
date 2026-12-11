// Pantalla de Buscar (mapa): el hover de la lista resalta el pin sin mover la vista. Un movimiento
// accidental del ratón no debe cambiar la ubicación ya encontrada; solo un clic deliberado recentra.
import { renderMapa } from "../../js/features/map/pages/mapa.js";

/** @type {Array<{ id: string | null, click: (() => void) | null }>} */
let marcadores = [];
/** @type {HTMLElement | null} */
let contenedorMapa = null;
/** @type {{ llamadas: { fitBounds: number, setView: number, panTo: number } } | null} */
let mapaFalso = null;

function instalarLeafletFalso() {
  marcadores = [];
  contenedorMapa = null;
  const llamadas = { fitBounds: 0, setView: 0, panTo: 0 };
  mapaFalso = {
    llamadas,
    esGoogle: false,
    fitBounds() {
      llamadas.fitBounds += 1;
    },
    // `crearMapaLeaflet` encadena `L.map(...).setView(...)`, así que debe devolver el mapa.
    setView() {
      llamadas.setView += 1;
      return this;
    },
    panTo() {
      llamadas.panTo += 1;
    },
    remove() {},
    stop() {},
    invalidateSize() {},
  };
  globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 0);
  globalThis.L = {
    map(contenedor) {
      contenedorMapa = contenedor;
      return mapaFalso;
    },
    tileLayer: () => ({ addTo() {} }),
    divIcon: (opciones) => opciones,
    marker(latlng, opciones) {
      const elemento = opciones.icon.html;
      contenedorMapa?.append(elemento);
      const marcador = {
        id: elemento.getAttribute("data-taller-id"),
        click: null,
        on(evento, cb) {
          if (evento === "click") this.click = cb;
        },
        addTo() {},
        getLatLng: () => ({ lat: latlng[0], lng: latlng[1] }),
        setLatLng() {},
        remove() {
          elemento.remove();
        },
      };
      marcadores.push(marcador);
      return marcador;
    },
  };
}

/** Espera a que se cumpla `condicion` (la pantalla pinta en un `setTimeout` y luego espera la API). */
async function esperarHasta(condicion, ms = 1500) {
  const inicio = Date.now();
  while (Date.now() - inicio < ms) {
    if (condicion()) return true;
    await new Promise((resolver) => setTimeout(resolver, 10));
  }
  return false;
}

const idDeFila = (fila) => (fila.querySelector('a[href^="#/taller/"]')?.getAttribute("href") ?? "").replace("#/taller/", "");
const pinDe = (id) => contenedorMapa.querySelector(`.pin[data-taller-id="${id}"]`);

afterEach(() => {
  document.body.replaceChildren();
  delete globalThis.L;
  delete globalThis.requestAnimationFrame;
  mapaFalso = null;
});

test("el hover de la lista marca el pin sin mover el mapa; el clic sí lo mueve", async () => {
  instalarLeafletFalso();
  const pantalla = await renderMapa({ consulta: new URLSearchParams() });
  document.body.append(pantalla);
  expect(await esperarHasta(() => document.querySelectorAll(".mapa__lateral .mapa__fila").length > 1)).toBe(true);

  const lista = document.querySelector(".mapa__lateral .mapa__lista");
  const filas = [...lista.querySelectorAll(".mapa__fila")];

  // Al buscar, el primer resultado queda elegido y su pin marcado.
  const marcado = contenedorMapa.querySelector(".pin--seleccionado");
  expect(marcado).not.toBeNull();
  const idElegido = marcado.getAttribute("data-taller-id");
  expect(idElegido).toBe(idDeFila(filas[0]));

  // Pasar el ratón por otra ficha: resalta su pin, pero el mapa no se mueve.
  const idHover = idDeFila(filas[1]);
  filas[1].dispatchEvent(new MouseEvent("mouseenter"));
  expect(mapaFalso.llamadas.panTo).toBe(0);
  expect(pinDe(idHover).classList.contains("pin--seleccionado")).toBe(true);
  expect(pinDe(idElegido).classList.contains("pin--seleccionado")).toBe(false);

  // Salir de la lista hacia el mapa: vuelve a marcar el elegido y el mapa sigue quieto.
  lista.dispatchEvent(new MouseEvent("mouseleave"));
  expect(mapaFalso.llamadas.panTo).toBe(0);
  expect(pinDe(idHover).classList.contains("pin--seleccionado")).toBe(false);
  expect(pinDe(idElegido).classList.contains("pin--seleccionado")).toBe(true);

  // Un clic deliberado en el pin sí recentra y elige ese taller.
  const objetivo = marcadores.filter((m) => m.id === idHover).at(-1);
  expect(objetivo?.click).toBeTruthy();
  objetivo.click();
  expect(mapaFalso.llamadas.panTo).toBe(1);
  expect(pinDe(idHover).classList.contains("pin--seleccionado")).toBe(true);
});
