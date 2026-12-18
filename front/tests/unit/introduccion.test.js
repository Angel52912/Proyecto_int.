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

  test("incluye las cifras, los servicios, el testimonio, los pasos y el cierre", () => {
    const nodo = pantalla();
    const texto = nodo.textContent ?? "";
    expect(texto).toContain("Sus clientes sí lo buscan. Pero no lo encuentran.");
    for (const cifra of ["80%", "70%", "92%", "45%"]) expect(texto).toContain(cifra);
    expect([...nodo.querySelectorAll(".intro-estadistica__cifra")].map((elemento) => elemento.textContent)).toEqual([
      "92%",
      "80%",
      "70%",
      "45%",
    ]);
    expect(texto).toContain("Si su taller no aparece ahí, para ellos no existe.");
    expect(texto).toContain("Ese cliente ya estaba listo para reparar.");
    expect(texto).toContain("La demanda existe; el reto es la visibilidad.");
    expect(texto).toContain("El oficio sigue vivo: los clientes dejaron de encontrarlos.");
    expect(texto).toContain("Investigación en Mérida y datos de la ENDUTIH");
    expect(texto).toContain(
      "En Mérida, nueve de cada diez talleres no tienen presencia en internet. Quien busca en línea rara vez llega a uno de ellos.",
    );
    expect(texto).toContain("Todo lo necesario para que lo encuentren y el trabajo llegue a su taller");
    expect([...nodo.querySelectorAll(".intro-servicio__titulo")].map((elemento) => elemento.textContent)).toEqual([
      "Presencia en el mapa",
      "Cotización desde el celular",
      "Catálogo con precios base",
      "Chat directo en la app",
      "Control por fases",
      "Reputación y confianza",
    ]);
    expect(texto).toContain("Chat directo en la app");
    expect(texto).not.toContain("WhatsApp");
    expect(texto).toContain(
      "Funciona en celulares sencillos y con poco internet. Usted se encarga del oficio; de la tecnología, nos encargamos nosotros.",
    );
    expect(texto).toContain("«Si usted estuviera en internet, tendría fila de gente aquí afuera.»");
    expect(texto).toContain("Tres pasos y su taller ya está visible");
    expect([...nodo.querySelectorAll(".intro-paso__titulo")].map((elemento) => elemento.textContent)).toEqual([
      "Cree su cuenta",
      "Arme su taller",
      "Reciba y entregue",
    ]);
    expect(texto).toContain("Únicamente se requieren sus datos y una fotografía de su identificación.");
    expect(texto).toContain("Su taller queda listo para que lo encuentren.");
    expect(texto).toContain("Reciba solicitudes, responda con su presupuesto y entregue el trabajo. El pago se realiza al recoger.");
    expect(texto).toContain("Su oficio tiene clientes. Ayúdelos a encontrarlo.");
    expect(texto).toContain("No lo tires, restáuralo.");
    expect(nodo.querySelector(".intro-hero__lead")?.textContent).toBe(
      "MiXanab pone su taller en el mapa, recibe solicitudes con fotografías del daño y acompaña cada pedido, fase a fase. Solo necesita su celular.",
    );
  });

  test("muestra capturas animadas de la app para cliente y taller", () => {
    const nodo = pantalla();
    const texto = nodo.textContent ?? "";
    expect(texto).toContain("Así se ve en la app");
    expect(texto).toContain("Lo que ya existe, funcionando para cada quien");
    expect(texto).toContain("Para quien busca reparar");
    expect(texto).toContain("Para el taller");
    expect(texto).toContain("Mapa");
    expect(texto).toContain("Chat");
    expect(texto).toContain("Tablero");
    expect(texto).toContain("Etapas");

    const mockups = [...nodo.querySelectorAll(".intro-mockup")];
    expect(mockups).toHaveLength(2);
    expect(nodo.querySelector(".intro-cap--mapa")).not.toBeNull();
    expect(nodo.querySelector(".intro-cap--chat")).not.toBeNull();
    expect(nodo.querySelector(".intro-cap--tablero")).not.toBeNull();
    expect(nodo.querySelector(".intro-cap--fases")).not.toBeNull();
    expect(texto).toContain("Talabartería El Centro");
    expect(texto).toContain("Solicitud #6914");
    expect(texto).toContain("Actualizar fase");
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
});
