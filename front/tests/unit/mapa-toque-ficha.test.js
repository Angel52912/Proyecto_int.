// Fichas y pines de Buscar (mapa): el primer toque elige y centra; el segundo abre el perfil. Si el taller ya
// estaba elegido, un solo toque lo abre. Se apoya en un Leaflet mínimo para observar los desplazamientos.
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

const filas = () => [...document.querySelectorAll(".mapa__lateral .mapa__fila")];
const idDeFila = (fila) => fila.getAttribute("data-taller-id");
const pinDe = (id) => contenedorMapa.querySelector(`.pin[data-taller-id="${id}"]`);
const ultimoPin = (id) => marcadores.filter((m) => m.id === id).at(-1);
/** La navegación por hash de jsdom se aplica en una tarea posterior al clic. */
const esperarTick = () => new Promise((resolver) => setTimeout(resolver, 0));

beforeEach(() => {
  window.location.hash = "";
});

afterEach(() => {
  document.body.replaceChildren();
  delete globalThis.L;
  delete globalThis.requestAnimationFrame;
  window.location.hash = "";
  mapaFalso = null;
});

test("el primer toque en una ficha la elige y centra; el segundo abre el perfil", async () => {
  instalarLeafletFalso();
  const pantalla = await renderMapa({ consulta: new URLSearchParams() });
  document.body.append(pantalla);
  expect(await esperarHasta(() => filas().length > 1)).toBe(true);

  const objetivo = filas()[1];
  const id = idDeFila(objetivo);
  objetivo.querySelector("a").click();

  // Primer toque: no navega, elige el taller y lleva la vista a su pin.
  expect(window.location.hash).toBe("");
  expect(mapaFalso.llamadas.panTo).toBe(1);
  expect(pinDe(id).classList.contains("pin--seleccionado")).toBe(true);
  expect(document.querySelector(`.mapa__fila[data-taller-id="${id}"]`).classList.contains("mapa__fila--elegida")).toBe(true);

  // Segundo toque sobre la ficha ya elegida: abre su perfil.
  document.querySelector(`.mapa__lateral .mapa__fila[data-taller-id="${id}"] a`).click();
  await esperarTick();
  expect(window.location.hash).toBe(`#/taller/${id}`);
});

test("una ficha que ya estaba elegida se abre con un solo toque", async () => {
  instalarLeafletFalso();
  const pantalla = await renderMapa({ consulta: new URLSearchParams() });
  document.body.append(pantalla);
  expect(await esperarHasta(() => filas().length > 1)).toBe(true);

  const primera = filas()[0];
  const id = idDeFila(primera);
  expect(primera.classList.contains("mapa__fila--elegida")).toBe(true);

  primera.querySelector("a").click();
  await esperarTick();
  expect(window.location.hash).toBe(`#/taller/${id}`);
  expect(mapaFalso.llamadas.panTo).toBe(0);
});

test("tocar un pin muestra su ficha; el segundo toque abre el perfil", async () => {
  instalarLeafletFalso();
  const pantalla = await renderMapa({ consulta: new URLSearchParams() });
  document.body.append(pantalla);
  expect(await esperarHasta(() => filas().length > 1)).toBe(true);

  const id = idDeFila(filas()[1]);
  ultimoPin(id).click();
  await esperarTick();

  // Primer toque: elige el taller, centra el mapa y marca su ficha en la lista.
  expect(window.location.hash).toBe("");
  expect(mapaFalso.llamadas.panTo).toBe(1);
  expect(pinDe(id).classList.contains("pin--seleccionado")).toBe(true);
  expect(document.querySelector(`.mapa__fila[data-taller-id="${id}"]`).classList.contains("mapa__fila--elegida")).toBe(true);

  // Segundo toque sobre el mismo pin: abre el perfil.
  ultimoPin(id).click();
  await esperarTick();
  expect(window.location.hash).toBe(`#/taller/${id}`);
});
