// Pines del mapa: pasar el ratón por una ficha solo marca el pin (no mueve la vista); mover el mapa
// queda para una acción deliberada (clic en el pin). Esto evita que un movimiento accidental de la lista
// cambie la ubicación que la persona ya había encontrado.
import { marcarPin, pintarPines } from "../../js/features/map/componentes.js";

/** @type {HTMLElement[]} */
let pinesCreados = [];

beforeEach(() => {
  pinesCreados = [];
  // Leaflet mínimo: `pintarPines` solo necesita crear marcadores y leer el HTML del pin.
  globalThis.L = {
    divIcon: (opciones) => opciones,
    marker: (_latlng, opciones) => {
      pinesCreados.push(opciones.icon.html);
      return { on() {}, addTo() {}, getLatLng: () => ({ lat: 0, lng: 0 }), setLatLng() {}, remove() {} };
    },
    tileLayer: () => ({ addTo() {} }),
  };
});

afterEach(() => {
  delete globalThis.L;
  document.body.replaceChildren();
});

/** Mapa falso que cuenta si lo movieron. */
function mapaFalso() {
  const llamadas = { fitBounds: 0, setView: 0, panTo: 0 };
  return {
    llamadas,
    esGoogle: false,
    fitBounds() {
      llamadas.fitBounds += 1;
    },
    setView() {
      llamadas.setView += 1;
    },
    panTo() {
      llamadas.panTo += 1;
    },
  };
}

const talleres = [
  { id: "r", name: "Solo reparación", lat: 20.97, lng: -89.62, services: ["repair"] },
  { id: "l", name: "Solo limpieza", lat: 20.98, lng: -89.63, services: ["cleaning"] },
  { id: "rl", name: "Ambos", lat: 20.99, lng: -89.64, services: ["repair", "cleaning"] },
];

test("cada pin lleva data-taller-id y el color de su servicio", () => {
  pinesCreados = [];
  pintarPines(mapaFalso(), talleres, { seleccionado: "l", ajustar: false });
  const porId = Object.fromEntries(pinesCreados.map((pin) => [pin.getAttribute("data-taller-id"), pin.className]));
  expect(porId).toEqual({
    r: "pin",
    l: "pin pin--limpieza pin--seleccionado",
    rl: "pin",
  });
});

test("ajustar:false no mueve la vista (hover y selección de pin)", () => {
  const mapa = mapaFalso();
  pintarPines(mapa, talleres, { seleccionado: "r", ajustar: false });
  expect(mapa.llamadas).toEqual({ fitBounds: 0, setView: 0, panTo: 0 });
});

test("marcarPin resalta solo el pin indicado y no toca el punto de tu ubicación", () => {
  const contenedor = document.createElement("div");
  for (const id of ["r", "l"]) {
    const pin = document.createElement("span");
    pin.className = "pin";
    pin.dataset.tallerId = id;
    contenedor.append(pin);
  }
  const ubicacion = document.createElement("span");
  ubicacion.className = "pin-ubicacion";
  contenedor.append(ubicacion);

  marcarPin(contenedor, "l");
  expect(contenedor.querySelector('[data-taller-id="r"]')?.classList.contains("pin--seleccionado")).toBe(false);
  expect(contenedor.querySelector('[data-taller-id="l"]')?.classList.contains("pin--seleccionado")).toBe(true);
  expect(ubicacion.classList.contains("pin--seleccionado")).toBe(false);

  // Salir de la lista sin taller elegido deja todos los pines sin resaltar.
  marcarPin(contenedor, null);
  expect(contenedor.querySelector(".pin--seleccionado")).toBeNull();
});
