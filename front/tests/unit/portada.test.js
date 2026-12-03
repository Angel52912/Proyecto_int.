// La portada se prueba en modo simulado: el acceso real se configura en apis/config.js.
import { jest } from "@jest/globals";

jest.unstable_mockModule("../../../apis/config.js", () => ({ USAR_API_SIMULADA: true }));
jest.unstable_mockModule("../../../apis/supabaseClient.js", () => ({ obtenerCliente: () => ({}), obtenerSesion: async () => null }));

const { renderPortada } = await import("../../js/features/auth/pages/portada.js");
const { renderIntroduccion } = await import("../../js/features/auth/pages/introduccion.js");
const { rutas } = await import("../../js/features/auth/routes.js");
const { instalarAlternadorVista } = await import("../../js/ui/vista.js");
const { fijarSesionSimulada, reiniciarSimulacion } = await import("../../../apis/api-mixanab/requests/simulacion.js");

describe("portada pública y adaptación PC", () => {
  afterEach(() => {
    document.querySelector(".alternador-vista")?.remove();
    delete document.documentElement.dataset.vista;
    localStorage.clear();
    reiniciarSimulacion();
  });

  test("muestra marca, eslogan, explicación, inicio de sesión y accesos de demo", () => {
    const pantalla = /** @type {HTMLElement} */ (renderPortada());
    expect(pantalla.classList.contains("portada")).toBe(true);
    expect(pantalla.querySelector(".acceso__marca")?.textContent).toContain("MiXanab");
    expect(pantalla.querySelector(".portada__eslogan")?.textContent).toBe("No lo tires, restáuralo.");
    expect(pantalla.textContent).toContain("En 3 pasos: elige un taller, describe el daño y paga al recoger.");
    const enlaces = [...pantalla.querySelectorAll("a")];
    expect(enlaces).toHaveLength(3);
    expect(enlaces[0].getAttribute("href")).toBe("#/acceso");
    expect(enlaces[0].textContent).toBe("Iniciar sesión");
    expect(enlaces[1].getAttribute("href")).toBe("#/simulacion");
    expect(enlaces[1].classList.contains("portada__simulado")).toBe(true);
    expect(enlaces[2].getAttribute("href")).toBe("#/mapa");
    expect(enlaces[2].textContent).toBe("Explorar talleres (demo)");
  });

  test("las rutas de inicio muestran la introducción pública", () => {
    for (const ruta of ["/", "/inicio"]) {
      expect(rutas.find((r) => r.path === ruta)).toMatchObject({ render: renderIntroduccion });
      expect(rutas.find((r) => r.path === ruta)?.requiereSesion).toBeUndefined();
    }
  });

  test("el alternador aparece solo para admin y cambia la vista", async () => {
    await instalarAlternadorVista();
    expect(document.querySelector(".alternador-vista")).toBeNull();

    fijarSesionSimulada({ sesion: true, rol: "admin" });
    await instalarAlternadorVista();
    const boton = /** @type {HTMLButtonElement} */ (document.querySelector(".alternador-vista"));
    expect(boton).not.toBeNull();
    expect(boton.textContent).toContain("Vista Android");

    boton.click();
    expect(document.documentElement.dataset.vista).toBe("pc");
    expect(boton.textContent).toContain("Vista Android");

    boton.click();
    expect(document.documentElement.dataset.vista).toBe("movil");
    expect(boton.textContent).toContain("Vista PC");
  });
});
