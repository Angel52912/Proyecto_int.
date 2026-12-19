// Introducción pública: barra fija, textos exactos, tarjeta decorativa y enlaces al acceso existente.
import { jest } from "@jest/globals";

jest.unstable_mockModule("../../../apis/config.js", () => ({ USAR_API_SIMULADA: true }));
jest.unstable_mockModule("../../../apis/supabaseClient.js", () => ({ obtenerCliente: () => ({}), obtenerSesion: async () => null }));

const { renderIntroduccion } = await import("../../js/features/auth/pages/introduccion.js");
const { rutas } = await import("../../js/features/auth/routes.js");

/** @returns {HTMLElement} */
function pantalla() {
  return /** @type {HTMLElement} */ (renderIntroduccion());
}

describe("introducción pública", () => {
  test("las rutas de inicio son públicas y muestran la introducción", () => {
    for (const ruta of ["/", "/inicio"]) {
      expect(rutas.find((r) => r.path === ruta)).toMatchObject({ render: renderIntroduccion });
      expect(rutas.find((r) => r.path === ruta)?.requiereSesion).toBeUndefined();
    }
  });

  test("la barra fija tiene marca y un solo Iniciar sesión, más Crear cuenta", () => {
    const nodo = pantalla();
    const barra = /** @type {HTMLElement} */ (nodo.querySelector(".intro__barra"));
    expect(barra).not.toBeNull();
    expect(barra.querySelector(".marca")?.textContent).toContain("MiXanab");

    const accesos = [...barra.querySelectorAll(".intro__acciones a")];
    expect(accesos.map((enlace) => enlace.textContent)).toEqual(["Iniciar sesión", "Crear cuenta"]);
    expect(accesos.map((enlace) => enlace.getAttribute("href"))).toEqual(["#/acceso", "#/acceso/crear"]);

    const anclas = [...barra.querySelectorAll(".intro__anclas a")];
    expect(anclas.map((enlace) => enlace.textContent)).toEqual(["Para talleres", "Para clientes", "Cómo funciona", "Preguntas"]);
    expect(anclas.map((enlace) => enlace.getAttribute("href"))).toEqual(["#para-talleres", "#para-clientes", "#como-funciona", "#preguntas"]);

    // Un único punto de "Iniciar sesión": el de la barra.
    expect(nodo.textContent.match(/Iniciar sesión/g)).toHaveLength(1);
  });

  test("hero con el titular exacto y la llamada a registrar el taller", () => {
    const nodo = pantalla();
    const titulo = /** @type {HTMLElement} */ (nodo.querySelector("#intro-titulo"));
    expect(titulo.textContent).toBe("Que lo encuentren los clientes que hoy pasan de largo.");
    expect(titulo.querySelector("em")?.textContent).toBe("pasan de largo.");
    expect(nodo.textContent).toContain("Para talabarteros y talleres de calzado · Mérida");
    expect(nodo.textContent).toContain("MiXanab pone su taller en el mapa");

    const registrar = [...nodo.querySelectorAll("a")].filter((enlace) => enlace.textContent === "Registrar mi taller");
    expect(registrar.length).toBeGreaterThanOrEqual(1);
    for (const enlace of registrar) expect(enlace.getAttribute("href")).toBe("#/acceso/crear");

    const buscar = [...nodo.querySelectorAll("a")].filter((enlace) => enlace.textContent === "Busco un taller");
    expect(buscar.length).toBeGreaterThanOrEqual(1);
    for (const enlace of buscar) expect(enlace.getAttribute("href")).toBe("#/acceso/crear");

    expect(nodo.textContent).toContain("Entra con tu correo o con tu cuenta de Google.");
    expect(nodo.textContent).toContain("92 % de los clientes prefiere reparar antes que tirar");

    // Cada llamada de acceso lleva a su pantalla; las anclas internas apuntan a secciones de la misma página.
    expect([...nodo.querySelectorAll("a")].every((enlace) => {
      const href = enlace.getAttribute("href") ?? "";
      return href === "#/acceso/crear" || href === "#/acceso" || href.startsWith("#para-") || href === "#como-funciona" || href === "#preguntas";
    })).toBe(true);
  });

  test("la tarjeta del pedido es decorativa y queda en la Fase 2 (sin animación en jsdom)", () => {
    const tarjeta = /** @type {HTMLElement} */ (pantalla().querySelector(".intro-tarjeta"));
    expect(tarjeta.getAttribute("aria-hidden")).toBe("true");
    expect(tarjeta.querySelector("[aria-live]")).toBeNull();
    expect(tarjeta.querySelector(".intro-tarjeta__etiqueta")?.textContent).toBe("PEDIDO #6914");
    expect(tarjeta.querySelector(".intro-tarjeta__titulo")?.textContent).toBe("Botas de cuero");
    expect(tarjeta.querySelector(".intro-tarjeta__insignia")?.textContent).toBe("Fase 2 de 4");
    expect(tarjeta.querySelectorAll(".intro-tarjeta__segmentos i")).toHaveLength(4);
    expect(tarjeta.querySelectorAll(".intro-tarjeta__segmentos i.on")).toHaveLength(2);
    expect(tarjeta.querySelectorAll(".intro-tarjeta__fase")).toHaveLength(4);
    expect([...tarjeta.querySelectorAll(".intro-tarjeta__nombre")].map((n) => n.textContent)).toEqual([
      "Inspección",
      "Desinfección / pretratamiento",
      "Limpieza / reparación",
      "Secado / detallado",
    ]);
    expect(tarjeta.querySelector(".intro-tarjeta__fase.actual")?.getAttribute("data-fase")).toBe("2");
    expect(tarjeta.querySelector(".intro-tarjeta__pie")?.textContent).toBe("El taller sube una foto en cada cambio de fase.");
  });

  test("incluye las cifras, por qué, testimonio, pasos y cierre", () => {
    const nodo = pantalla();
    const texto = nodo.textContent ?? "";
    expect(texto).toContain("Tus clientes sí te buscan. Pero no te encuentran.");
    for (const cifra of ["80 %", "70 %", "92 %", "45 %"]) expect(texto).toContain(cifra);
    expect([...nodo.querySelectorAll(".intro-estadistica__cifra")].map((elemento) => elemento.textContent)).toEqual([
      "80 %",
      "70 %",
      "92 %",
      "45 %",
    ]);
    expect(texto).toContain("de los jóvenes busca primero en internet cuando algo se les rompe.");
    expect(texto).toContain("se rinde y compra nuevo si no encuentra un taller cerca.");
    expect(texto).toContain("prefiere reparar antes que tirar. La demanda ya existe.");
    expect(texto).toContain("Fuente: investigación del equipo MiXanab en Mérida; el 65 % de los comercios de servicios no usa herramientas digitales (ENDUTIH).");

    // Las seis tarjetas planas desaparecen; su contenido pasa a las filas y los chips.
    expect(nodo.querySelector(".intro-servicio")).toBeNull();
    expect(texto).not.toContain("Todo lo necesario para que lo encuentren y el trabajo llegue a su taller");
    expect(texto).not.toContain("Funciona en celulares sencillos y con poco internet. Usted se encarga del oficio");

    expect(texto).toContain("Tu oficio no se acaba. Solo necesita que lo encuentren.");
    expect([...nodo.querySelectorAll(".intro-porque__titulo")].map((elemento) => elemento.textContent)).toEqual([
      "Para tu taller",
      "Para tus clientes",
      "Si nada cambia",
    ]);
    expect(texto).toContain("Visibilidad más allá de los clientes de tu calle");
    expect(texto).toContain("Cada taller que cierra se lleva conocimientos de generaciones.");

    expect(texto).toContain("«Si usted estuviera en internet, tendría fila de gente aquí afuera.»");
    expect(texto).toContain("Lo que le dicen los clientes jóvenes a un reparador que entrevistamos.");

    expect(texto).toContain("Tres pasos y tu taller ya está visible");
    expect([...nodo.querySelectorAll(".intro-paso__titulo")].map((elemento) => elemento.textContent)).toEqual([
      "Crea tu cuenta",
      "Arma tu taller",
      "Recibe y entrega",
    ]);
    expect(texto).toContain('Elige "Soy artesano" y verifica tu correo.');
    expect(texto).toContain("Nombre, fotos, horario y precio desde.");
    expect(texto).toContain("Atiende solicitudes por fases. El cliente paga al recoger.");
    expect([...nodo.querySelectorAll(".intro-pasos__cta a")].map((elemento) => elemento.textContent)).toEqual(["Registrar mi taller"]);

    expect(texto).toContain("Tu oficio tiene clientes. Ayúdalos a encontrarte.");
    expect(texto).toContain("No lo tires, restáuralo.");
    expect(nodo.querySelector(".intro-hero__lead")?.textContent).toBe(
      "MiXanab pone su taller en el mapa, recibe solicitudes con fotografías del daño y acompaña cada pedido, fase a fase. Solo necesita su celular.",
    );
  });

  test("las secciones principales siguen el orden de la sección 5", () => {
    const nodo = pantalla();
    const selectores = [
      ".intro-hero",
      ".intro-cifras",
      ".intro-audiencia",
      ".intro-chips",
      ".intro-porque",
      ".intro-testimonio",
      "#como-funciona",
      "#preguntas",
      ".intro-cierre",
    ];
    const elementos = selectores.map((selector) => {
      const elemento = nodo.querySelector(selector);
      expect(elemento).not.toBeNull();
      return /** @type {HTMLElement} */ (elemento);
    });
    for (let i = 1; i < elementos.length; i += 1) {
      expect(elementos[i - 1].compareDocumentPosition(elementos[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    expect(nodo.querySelectorAll("h1")).toHaveLength(1);
  });

  test("FAQ nativa con seis preguntas verificadas y sin precio", () => {
    const nodo = pantalla();
    const seccion = /** @type {HTMLElement} */ (nodo.querySelector("#preguntas"));
    expect(seccion).not.toBeNull();
    expect(seccion.querySelector("h2")?.textContent).toBe("Preguntas frecuentes");

    const items = [...nodo.querySelectorAll(".intro-faq__item")];
    expect(items.map((item) => item.tagName)).toEqual(Array(6).fill("DETAILS"));
    expect(items.map((item) => item.querySelector("summary")?.textContent?.trim())).toEqual([
      "¿Necesito saber de tecnología?",
      "¿Funciona en mi celular?",
      "¿Cómo me pagan?",
      "¿Cómo sé si un taller es de confianza?",
      "¿Funciona fuera de Mérida?",
      "¿Puedo cambiar de rol después?",
    ]);
    for (const item of items) {
      expect(item.getAttribute("name")).toBe("faq");
      expect(item.querySelector("summary .intro-faq__chevron")).not.toBeNull();
      expect(item.querySelector(".intro-faq__respuesta")?.textContent).toBeTruthy();
    }

    const texto = nodo.textContent ?? "";
    expect(texto).toContain("No. MiXanab está hecho para celulares sencillos y poco internet. Si ya usas WhatsApp, puedes usar MiXanab.");
    expect(texto).toContain("Sí. Es una app web que se adapta al celular y a la computadora, y no necesitas descargarla de una tienda.");
    expect(texto).toContain("El cliente paga al recoger su pedido, directamente en el taller.");
    expect(texto).toContain("Cada taller muestra calificación, fotos y servicios, y puedes seguir tu pedido por fases, con una foto en cada cambio.");
    expect(texto).toContain("Por ahora MiXanab opera en Mérida, Yucatán.");
    expect(texto).toContain("Al crear tu cuenta eliges si eres cliente o artesano, y ese rol no se puede cambiar después.");
    expect(texto).not.toContain("¿Cuánto cuesta?");
  });

  test("cierre en talón con dos botones y pie sin datos pendientes", () => {
    const nodo = pantalla();
    const cierre = /** @type {HTMLElement} */ (nodo.querySelector(".intro-cierre"));
    expect(cierre.querySelector("h2")?.textContent).toBe("Tu oficio tiene clientes. Ayúdalos a encontrarte.");
    expect(cierre.querySelector(".intro-cierre__talon")).not.toBeNull();
    expect(cierre.querySelector(".intro-cierre__ojal")).not.toBeNull();
    expect([...cierre.querySelectorAll(".intro-cierre__acciones a")].map((enlace) => enlace.textContent)).toEqual([
      "Registrar mi taller",
      "Busco un taller",
    ]);

    const pie = /** @type {HTMLElement} */ (nodo.querySelector(".intro-pie"));
    expect(pie.querySelector(".marca")?.textContent).toContain("MiXanab");
    expect(pie.textContent).toContain("No lo tires, restáuralo.");
    expect([...pie.querySelectorAll(".intro-pie__columna")].map((columna) => columna.querySelector("h3")?.textContent)).toEqual([
      "Producto",
      "Cuenta y legal",
    ]);
    const columnas = [...pie.querySelectorAll(".intro-pie__columna")];
    expect([...columnas[0].querySelectorAll("a")].map((enlace) => enlace.textContent)).toEqual([
      "Para talleres",
      "Para clientes",
      "Cómo funciona",
      "Preguntas",
    ]);
    expect([...columnas[0].querySelectorAll("a")].map((enlace) => enlace.getAttribute("href"))).toEqual([
      "#para-talleres",
      "#para-clientes",
      "#como-funciona",
      "#preguntas",
    ]);
    expect([...columnas[1].querySelectorAll("a")].map((enlace) => enlace.textContent)).toEqual(["Crear cuenta"]);
    expect(pie.textContent).toContain("© 2026 MiXanab · Mérida, Yuc.");
    expect(pie.textContent).not.toContain("Iniciar sesión");
    expect(pie.textContent).not.toContain("Términos y condiciones");
    expect(pie.textContent).not.toContain("Aviso de privacidad");
    expect(pie.textContent).not.toContain("¿Dudas?");
    expect(pie.textContent).not.toContain("WhatsApp");
  });

  test("muestra capacidades reales en chips no interactivos", () => {
    const nodo = pantalla();
    const chips = [...nodo.querySelectorAll(".intro-chip")];
    expect(chips.map((chip) => chip.textContent)).toEqual([
      "Perfil del taller",
      "Mapa de Mérida",
      "Catálogo con precios base",
      "Solicitudes con fotos",
      "Presupuestos con fecha",
      "Chat directo",
      "Seguimiento por fases",
      "Avisos",
      "Calificaciones",
      "Pago al recoger",
      "Tema claro y oscuro",
      "Funciona en tu celular",
    ]);
    expect(nodo.textContent).toContain("Todo en un solo lugar");
    for (const chip of chips) {
      expect(chip.tagName).toBe("LI");
      expect(chip.textContent).not.toContain("WhatsApp");
    }
  });

  test("muestra pestañas de audiencia con capturas y teclado completo", () => {
    const nodo = pantalla();
    const texto = nodo.textContent ?? "";
    expect(texto).toContain("Cómo funciona");
    expect(texto).toContain("Una app, dos lados");
    expect(texto).toContain("Talleres y clientes en el mismo lugar.");

    const tablist = /** @type {HTMLElement} */ (nodo.querySelector('[role="tablist"]'));
    expect(tablist.getAttribute("aria-label")).toBe("Elige tu perfil");
    const tabs = [...nodo.querySelectorAll('[role="tab"]')];
    expect(tabs.map((tab) => tab.textContent)).toEqual(["Para talleres", "Para clientes"]);
    expect(tabs[0].getAttribute("aria-selected")).toBe("true");
    expect(tabs[1].getAttribute("aria-selected")).toBe("false");
    expect(tabs[0].getAttribute("tabindex")).toBe("0");
    expect(tabs[1].getAttribute("tabindex")).toBe("-1");

    const paneles = [...nodo.querySelectorAll('[role="tabpanel"]')];
    expect(paneles.map((panel) => panel.id)).toEqual(["panel-talleres", "panel-clientes"]);
    expect(paneles[1].hasAttribute("hidden")).toBe(true);

    // 3 filas por audiencia y visual en cada una.
    expect(nodo.querySelectorAll("#panel-talleres .intro-audiencia__fila")).toHaveLength(3);
    expect(nodo.querySelectorAll("#panel-clientes .intro-audiencia__fila")).toHaveLength(3);
    const capturas = [...nodo.querySelectorAll(".intro-captura__imagen")];
    expect(capturas).toHaveLength(6);
    for (const img of capturas) {
      expect(img.getAttribute("loading")).toBe("lazy");
      expect(img.getAttribute("decoding")).toBe("async");
      expect(img.getAttribute("width")).toBe("1440");
      expect(img.getAttribute("height")).toBe("900");
      expect(img.getAttribute("alt")).not.toBe("");
      expect(img.getAttribute("src")).toMatch(/^front\/assets\/intro\/.+\.webp$/);
    }
    expect(texto).toContain("Sal en el mapa, donde la gente ya busca.");
    expect(texto).toContain("o porque estás disponible ahora.");
    expect(texto).toContain("Recibe solicitudes con fotos y cotiza desde el celular.");
    expect(texto).toContain("Lleva cada pedido por fases.");
    expect(texto).toContain("Encuentra un taller cerca de ti.");
    expect(texto).toContain("Pide tu cotización con fotos.");
    expect(texto).toContain("Sigue tu pedido paso a paso.");

    // Teclado: derecha activa la otra pestaña; Home vuelve a la primera.
    tabs[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(tabs[1].getAttribute("aria-selected")).toBe("true");
    expect(paneles[0].hasAttribute("hidden")).toBe(true);
    expect(paneles[1].hasAttribute("hidden")).toBe(false);
    tabs[1].dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    expect(tabs[0].getAttribute("aria-selected")).toBe("true");
    expect(paneles[0].hasAttribute("hidden")).toBe(false);

    // El enlace de la barra abre la pestaña sin pelear con el router por el hash.
    const anclaClientes = /** @type {HTMLAnchorElement} */ (
      [...nodo.querySelectorAll(".intro__ancla")].find((a) => a.textContent === "Para clientes")
    );
    const clic = new MouseEvent("click", { bubbles: true, cancelable: true });
    anclaClientes.dispatchEvent(clic);
    expect(clic.defaultPrevented).toBe(true);
    expect(tabs[1].getAttribute("aria-selected")).toBe("true");
    expect(paneles[1].hasAttribute("hidden")).toBe(false);
  });

  test("avisa al intentar ir a la sección en la que ya estás", () => {
    const nodo = pantalla();
    document.body.append(nodo);
    const rectOriginal = Element.prototype.getBoundingClientRect;
    // Todas las secciones "visibles": el aviso debe depender de la pestaña activa en "Una app, dos lados".
    Element.prototype.getBoundingClientRect = () => ({
      top: 0, bottom: 800, left: 0, right: 400, width: 400, height: 800, x: 0, y: 0, toJSON: () => ({}),
    });

    try {
      const ancla = (/** @type {string} */ texto) => /** @type {HTMLAnchorElement} */ (
        [...nodo.querySelectorAll(".intro__ancla")].find((enlace) => enlace.textContent === texto)
      );

      // La pestaña de talleres ya está activa: avisa y no cambia de pestaña.
      ancla("Para talleres").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      expect(document.querySelector(".avisos-flotantes")?.textContent).toContain("Ya estás en Para talleres.");
      expect(nodo.querySelector("#tab-talleres")?.getAttribute("aria-selected")).toBe("true");

      // Con la pestaña de clientes activa, el aviso nombra esa pestaña y reemplaza al anterior.
      nodo.querySelector("#tab-clientes")?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      ancla("Para clientes").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      expect(document.querySelectorAll(".aviso-flotante")).toHaveLength(1);
      expect(document.querySelector(".avisos-flotantes")?.textContent).toContain("Ya estás en Para clientes.");

      // Cómo funciona también avisa y deja un solo aviso a la vista.
      ancla("Cómo funciona").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      expect(document.querySelectorAll(".aviso-flotante")).toHaveLength(1);
      expect(document.querySelector(".avisos-flotantes")?.textContent).toContain("Ya estás en Cómo funciona.");
    } finally {
      Element.prototype.getBoundingClientRect = rectOriginal;
      document.querySelector(".avisos-flotantes")?.remove();
      nodo.remove();
    }
  });

  test("las secciones vuelven a animarse al salir y regresar", () => {
    const teniaObservador = "IntersectionObserver" in window;
    const original = window.IntersectionObserver;
    /** @type {any[]} */
    const instancias = [];
    class ObservadorFalso {
      /** @param {(entradas: any[]) => void} callback */
      constructor(callback) {
        this.callback = callback;
        this.observados = [];
        instancias.push(this);
      }
      /** @param {Element} elemento */
      observe(elemento) {
        this.observados.push(elemento);
      }
      /** @param {Element} elemento */
      unobserve(elemento) {
        this.observados = this.observados.filter((otro) => otro !== elemento);
      }
      disconnect() {
        this.observados = [];
      }
    }
    // @ts-expect-error: se sustituye solo durante la prueba.
    window.IntersectionObserver = ObservadorFalso;
    try {
      pantalla();
      const observador = instancias[instancias.length - 1];
      const primera = /** @type {Element} */ (observador.observados[0]);
      expect(primera.classList.contains("intro-revelado")).toBe(false);

      observador.callback([{ target: primera, isIntersecting: true, intersectionRatio: 0.5 }]);
      expect(primera.classList.contains("intro-revelado")).toBe(true);

      observador.callback([{ target: primera, isIntersecting: false, intersectionRatio: 0 }]);
      expect(primera.classList.contains("intro-revelado")).toBe(false);

      observador.callback([{ target: primera, isIntersecting: true, intersectionRatio: 0.5 }]);
      expect(primera.classList.contains("intro-revelado")).toBe(true);
    } finally {
      if (teniaObservador) window.IntersectionObserver = original;
      else delete window.IntersectionObserver;
    }
  });

  test("sin IntersectionObserver todo aparece de inmediato", () => {
    const nodo = pantalla();
    const revelables = [...nodo.querySelectorAll(".intro-revelar")];
    expect(revelables.length).toBeGreaterThan(0);
    expect(revelables.every((elemento) => elemento.classList.contains("intro-revelado"))).toBe(true);
  });

  test("anclas y referencias aria apuntan a ids existentes y únicos", () => {
    const nodo = pantalla();
    const ids = [...nodo.querySelectorAll("[id]")].map((elemento) => elemento.id);
    expect(new Set(ids).size).toBe(ids.length);

    const destinos = [...nodo.querySelectorAll('a[href^="#"]')]
      .map((enlace) => enlace.getAttribute("href") ?? "")
      .filter((href) => href.startsWith("#") && !href.startsWith("#/"))
      .map((href) => href.slice(1));
    expect(destinos.length).toBeGreaterThan(0);
    for (const destino of destinos) expect(nodo.querySelector(`#${destino}`)).not.toBeNull();

    const referencias = [...nodo.querySelectorAll("[aria-labelledby], [aria-controls]")].flatMap((elemento) => [
      ...(elemento.getAttribute("aria-labelledby")?.split(/\s+/) ?? []),
      ...(elemento.getAttribute("aria-controls")?.split(/\s+/) ?? []),
    ]);
    for (const referencia of referencias.filter(Boolean)) expect(nodo.querySelector(`#${referencia}`)).not.toBeNull();
  });
});
