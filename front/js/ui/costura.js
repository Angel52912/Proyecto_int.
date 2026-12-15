// Motivo de costura de MiXanab (talabartería): puntada corrida, hileras de punto de cruz y líneas de puntadas
// que siguen un trazo. Lo comparten el acceso y el seguimiento del pedido. Es decorativo: `aria-hidden` y sin
// interacción, y no debe tapar contenido.

const SVG = "http://www.w3.org/2000/svg";

/**
 * @param {string} etiqueta
 * @param {Record<string, string | number>} [attrs]
 * @returns {SVGElement}
 */
function nodo(etiqueta, attrs = {}) {
  const elemento = document.createElementNS(SVG, etiqueta);
  for (const [nombre, valor] of Object.entries(attrs)) elemento.setAttribute(nombre, String(valor));
  return elemento;
}

/** @typedef {[[number, number], [number, number], [number, number], [number, number]]} Curva */

/**
 * Punto de una curva cúbica (t de 0 a 1).
 * @param {Curva} curva
 * @param {number} t
 * @returns {{ x: number, y: number }}
 */
function punto(curva, t) {
  const u = 1 - t;
  const [a, b, c, d] = curva;
  return {
    x: u ** 3 * a[0] + 3 * u ** 2 * t * b[0] + 3 * u * t ** 2 * c[0] + t ** 3 * d[0],
    y: u ** 3 * a[1] + 3 * u ** 2 * t * b[1] + 3 * u * t ** 2 * c[1] + t ** 3 * d[1],
  };
}

/**
 * Inclinación de la curva en `t`, para girar cada cruz y que siga el trazo.
 * @param {Curva} curva
 * @param {number} t
 * @returns {number} grados
 */
function inclinacion(curva, t) {
  const u = 1 - t;
  const [a, b, c, d] = curva;
  const dx = 3 * u ** 2 * (b[0] - a[0]) + 6 * u * t * (c[0] - b[0]) + 3 * t ** 2 * (d[0] - c[0]);
  const dy = 3 * u ** 2 * (b[1] - a[1]) + 6 * u * t * (c[1] - b[1]) + 3 * t ** 2 * (d[1] - c[1]);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

/**
 * Hilera de punto de cruz con espaciado parejo y alineada a la curva.
 * @param {SVGElement} svg
 * @param {string} simbolo id del `<path>` con la "x"
 * @param {Curva} curva
 * @param {number} paso distancia entre cruces
 */
function filaDeCruces(svg, simbolo, curva, paso) {
  const muestras = 360;
  let recorrido = 0;
  let desde = punto(curva, 0);
  let siguiente = paso / 2;
  for (let i = 1; i <= muestras; i += 1) {
    const t = i / muestras;
    const hasta = punto(curva, t);
    recorrido += Math.hypot(hasta.x - desde.x, hasta.y - desde.y);
    desde = hasta;
    if (recorrido < siguiente) continue;
    svg.append(
      nodo("use", {
        href: `#${simbolo}`,
        transform: `translate(${hasta.x.toFixed(1)} ${hasta.y.toFixed(1)}) rotate(${inclinacion(curva, t).toFixed(1)})`,
        "stroke-opacity": 0.3,
      }),
    );
    siguiente += paso;
  }
}

/**
 * @param {Curva} curva
 * @returns {string}
 */
function trazo(curva) {
  const [a, b, c, d] = curva;
  return `M${a[0]} ${a[1]}C${b[0]} ${b[1]} ${c[0]} ${c[1]} ${d[0]} ${d[1]}`;
}

/** @param {"escritorio" | "movil"} variante */
/**
 * @param {"escritorio" | "movil"} variante
 * @param {"actual" | "fluido"} [modo]
 */
export function crearCostura(variante, modo = "actual") {
  const escritorio = variante === "escritorio";
  const fluido = modo === "fluido";
  const svg = nodo("svg", {
    class: `costura costura--${variante}`,
    viewBox: escritorio ? "0 0 1440 900" : "0 0 400 800",
    preserveAspectRatio: "xMidYMid slice",
    "aria-hidden": "true",
    focusable: "false",
  });

  // S?mbolo de la puntada en cruz: una "x" peque?a y pareja, reutilizada en toda la hilera.
  const simbolo = `costura-cruz-${variante}${fluido ? "-fluido" : ""}`;
  const defs = nodo("defs");
  defs.append(nodo("path", { id: simbolo, d: "M-5 -5L5 5M5 -5L-5 5" }));
  svg.append(defs);

  /** Puntada corrida: la curva punteada que ya exist?a. @param {number} cx @param {number} cy @param {number} r @param {string} guion */
  const anillo = (cx, cy, r, guion) => svg.append(nodo("circle", { cx, cy, r, "stroke-dasharray": guion, "stroke-opacity": 0.34 }));

  if (escritorio) {
    if (fluido) {
      // Versi?n fluida/superpuesta (intro): curvas org?nicas y capas, como costura real.
      anillo(120, 860, 300, "8 10");
      anillo(120, 860, 262, "3 9");
      svg.append(nodo("path", { d: trazo([[-20, 150], [200, 60], [380, 260], [640, 170]]), "stroke-dasharray": "7 9", "stroke-opacity": 0.34 }));
      svg.append(nodo("path", { d: trazo([[1460, 720], [1250, 650], [1190, 870], [980, 800]]), "stroke-dasharray": "7 9", "stroke-opacity": 0.34 }));
      filaDeCruces(svg, simbolo, [[-20, 190], [200, 100], [380, 300], [660, 214]], 44);
      filaDeCruces(svg, simbolo, [[1430, 690], [1230, 620], [1170, 840], [960, 770]], 44);
      svg.append(
        nodo("path", {
          d: trazo([[150, 470], [230, 420], [300, 520], [400, 462]]),
          "stroke-dasharray": "12 10",
          "stroke-opacity": 0.32,
        }),
      );
      filaDeCruces(svg, simbolo, [[1400, 250], [1400, 390], [1400, 530], [1400, 670]], 46);
    } else {
      // Anillos inferiores: el arco se mantiene a la izquierda de los textos de la columna.
      anillo(-240, 860, 300, "8 10");
      anillo(-240, 860, 262, "3 9");
      svg.append(nodo("path", { d: trazo([[-20, 176], [200, 174], [380, 178], [640, 176]]), "stroke-dasharray": "7 9", "stroke-opacity": 0.34 }));
      svg.append(nodo("path", { d: trazo([[1460, 780], [1250, 710], [1190, 930], [980, 860]]), "stroke-dasharray": "7 9", "stroke-opacity": 0.34 }));
      // Hileras de punto de cruz paralelas a las curvas (ya no hay "x" sueltas).
      filaDeCruces(svg, simbolo, [[-20, 176], [200, 174], [380, 178], [660, 176]], 44);
      filaDeCruces(svg, simbolo, [[1430, 750], [1230, 680], [1170, 900], [960, 830]], 44);
      // L?nea de puntadas continua por el borde derecho, lejos del bloque de texto.
      svg.append(
        nodo("path", {
          d: trazo([[1360, 280], [1420, 380], [1340, 520], [1400, 660]]),
          "stroke-dasharray": "12 10",
          "stroke-opacity": 0.32,
        }),
      );
      // Hilera de puntadas paralela al borde derecho, como el borde cosido de una pieza de cuero.
      filaDeCruces(svg, simbolo, [[1400, 250], [1400, 390], [1400, 530], [1400, 670]], 46);
    }
  } else {
    if (fluido) {
      // Versi?n fluida/superpuesta (intro): curvas y capas suaves.
      anillo(390, 20, 150, "7 9");
      anillo(390, 20, 118, "3 9");
      svg.append(nodo("path", { d: trazo([[-10, 780], [80, 730], [160, 800], [260, 760]]), "stroke-dasharray": "7 9", "stroke-opacity": 0.34 }));
      svg.append(nodo("path", { d: trazo([[260, 760], [320, 740], [380, 740], [420, 770]]), "stroke-dasharray": "7 9", "stroke-opacity": 0.34 }));
      filaDeCruces(svg, simbolo, [[-10, 742], [80, 692], [160, 762], [280, 718]], 40);
      svg.append(
        nodo("path", {
          d: trazo([[40, 250], [120, 226], [180, 300], [268, 268]]),
          "stroke-dasharray": "11 9",
          "stroke-opacity": 0.32,
        }),
      );
      filaDeCruces(svg, simbolo, [[374, 390], [374, 480], [374, 570], [374, 660]], 42);
    } else {
      // En el celular hay menos espacio: se conserva la costura del borde inferior y la hilera
      // vertical del borde derecho; el resto de trazos se retira para no montarse sobre el texto.
      svg.append(nodo("path", { d: trazo([[-10, 790], [80, 786], [160, 790], [260, 788]]), "stroke-dasharray": "7 9", "stroke-opacity": 0.34 }));
      svg.append(nodo("path", { d: trazo([[260, 788], [320, 786], [380, 790], [420, 788]]), "stroke-dasharray": "7 9", "stroke-opacity": 0.34 }));
      filaDeCruces(svg, simbolo, [[374, 430], [374, 510], [374, 590], [374, 670]], 42);
    }
  }

  return svg;
}
