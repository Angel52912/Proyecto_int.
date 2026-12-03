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

    const enlaces = [...barra.querySelectorAll("a")];
    expect(enlaces.map((enlace) => enlace.textContent)).toEqual(["Iniciar sesión", "Crear cuenta"]);
    expect(enlaces.map((enlace) => enlace.getAttribute("href"))).toEqual(["#/acceso", "#/acceso"]);

    // Un único punto de "Iniciar sesión": el de la barra.
    expect(nodo.textContent.match(/Iniciar sesión/g)).toHaveLength(1);
  });

  test("hero con el titular exacto y la llamada a registrar el taller", () => {
    const nodo = pantalla();
    const titulo = /** @type {HTMLElement} */ (nodo.querySelector("#intro-titulo"));
    expect(titulo.textContent).toBe("Que te encuentren los clientes que hoy pasan de largo.");
    expect(titulo.querySelector("em")?.textContent).toBe("pasan de largo.");
    expect(nodo.textContent).toContain("Para talabarteros y talleres de calzado · Mérida");
    expect(nodo.textContent).toContain("MiXanab pone tu taller en el mapa");

    const registrar = [...nodo.querySelectorAll("a")].filter((enlace) => enlace.textContent === "Registrar mi taller");
    expect(registrar).toHaveLength(2);
    for (const enlace of registrar) expect(enlace.getAttribute("href")).toBe("#/acceso");

    const cliente = [...nodo.querySelectorAll("a")].find((enlace) => enlace.textContent?.includes("Crea tu cuenta de cliente"));
    expect(cliente?.getAttribute("href")).toBe("#/acceso");
    // Todos los accesos de la introducción entran al primer paso del flujo de acceso.
    expect([...nodo.querySelectorAll("a")].every((enlace) => enlace.getAttribute("href") === "#/acceso")).toBe(true);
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
    expect(texto).toContain("Tus clientes sí te buscan. Pero no te encuentran.");
    for (const cifra of ["80%", "70%", "92%", "45%"]) expect(texto).toContain(cifra);
    expect(texto).toContain("Si tu taller no aparece ahí, para ellos no existes.");
    expect(texto).toContain("Ese cliente era tuyo.");
    expect(texto).toContain("ya quieren reparar, solo no te encuentran.");
    expect(texto).toContain("Investigación en Mérida y datos de la ENDUTIH");
    expect(texto).toContain(
      "El 90% de los talleres no aparece en internet. Por eso, de cada 100 personas que buscan un taller, menos de 15 logran encontrar uno.",
    );
    expect(texto).toContain("Todo lo que necesitas para que te encuentren y te llegue más trabajo");
    expect(texto).toContain("Chat directo en la app");
    expect(texto).not.toContain("WhatsApp");
    expect(texto).toContain(
      "Funciona en celulares sencillos y con poco internet. Tú sabes de piel y pegamento; de tecnología no necesitas saber nada.",
    );
    expect(texto).toContain("«Si usted estuviera en internet, tendría fila de gente aquí afuera.»");
    expect(texto).toContain("Tres pasos y tu taller ya está visible");
    expect(texto).toContain("Solo te pide tus datos y una foto de tu identificación.");
    expect(texto).toContain("Tu taller queda listo para que lo encuentren.");
    expect(texto).toContain("Recibe solicitudes, responde con tu presupuesto y entrega el trabajo. El cliente paga al recoger.");
    expect(texto).toContain("Tu oficio tiene clientes. Ayúdalos a encontrarte.");
    expect(texto).toContain("No lo tires, restáurala.");
    expect(nodo.querySelector(".intro-hero__lead")?.textContent).toBe(
      "MiXanab pone tu taller en el mapa, te manda solicitudes con fotos del daño y te deja llevar cada pedido por fases. Con tu celular basta.",
    );
  });

  test("sin IntersectionObserver todo aparece de inmediato", () => {
    const nodo = pantalla();
    const revelables = [...nodo.querySelectorAll(".intro-revelar")];
    expect(revelables.length).toBeGreaterThan(0);
    expect(revelables.every((elemento) => elemento.classList.contains("intro-revelado"))).toBe(true);
  });
});
