// Mejoras de vista: cuándo abre un taller cerrado, dirección sin colonia repetida y pantallas vacías con título.
import { jest } from "@jest/globals";

jest.unstable_mockModule("../../../apis/supabaseClient.js", () => ({ obtenerCliente: () => ({}), obtenerSesion: async () => null }));

const { crearDescripcion, direccionCompleta, proximaApertura } = await import("../../js/features/map/pages/perfil-taller.js");
const { crearVacio } = await import("../../js/ui/estados.js");

// Lunes a viernes de 09:00 a 18:00 (el 23 de noviembre de 2026 es lunes).
const semana = Object.fromEntries(["mon", "tue", "wed", "thu", "fri"].map((d) => [d, [{ open: "09:00", close: "18:00" }]]));
const dia = (fecha, hora) => new Date(2026, 10, fecha, hora, 0);

test("dice cuándo vuelve a abrir un taller cerrado", () => {
  expect(proximaApertura(semana, dia(23, 7))).toBe("Abre hoy a las 09:00");
  expect(proximaApertura(semana, dia(23, 20))).toBe("Abre mañana a las 09:00");
  expect(proximaApertura(semana, dia(28, 12))).toBe("Abre el lunes a las 09:00"); // sábado
  expect(proximaApertura(semana, dia(23, 10))).toBeNull(); // está abierto
  expect(proximaApertura(null, dia(23, 10))).toBeNull();
});

test("la dirección no repite la colonia", () => {
  expect(direccionCompleta("Calle 60 #500, Centro", "Centro")).toBe("Calle 60 #500, Centro, Mérida");
  expect(direccionCompleta("Calle 21 #102", "Itzimná")).toBe("Calle 21 #102, Itzimná, Mérida");
  expect(direccionCompleta("Calle 21 #102", "")).toBe("Calle 21 #102, Mérida");
});

test("«Acerca del taller» solo aparece con descripción y respeta saltos de línea", () => {
  expect(crearDescripcion({ description: null })).toBeNull();
  expect(crearDescripcion({ description: "   " })).toBeNull();

  const seccion = crearDescripcion({ description: "Taller familiar.\nReparamos calzado de piel." });
  expect(seccion?.querySelector(".seccion__titulo")?.textContent).toBe("Acerca del taller");
  const parrafo = seccion?.querySelector(".perfil-taller__descripcion");
  expect(parrafo?.textContent).toBe("Taller familiar.\nReparamos calzado de piel.");
  expect(parrafo?.innerHTML).toContain("\n");
  expect(seccion?.querySelector(".perfil-taller__descripcion-toggle")).toBeNull();
});

test("la descripción larga muestra extracto y alterna Ver más/Ver menos sin HTML", () => {
  const texto = `${"<script>alert(1)</script>\n".repeat(30)}`;
  const seccion = crearDescripcion({ description: texto });
  const parrafo = /** @type {HTMLElement} */ (seccion?.querySelector(".perfil-taller__descripcion"));
  const boton = /** @type {HTMLButtonElement} */ (seccion?.querySelector(".perfil-taller__descripcion-toggle"));

  expect(texto.length).toBeGreaterThan(280);
  expect(parrafo.textContent?.endsWith("…")).toBe(true);
  expect(parrafo.textContent).not.toBe(texto.trim());
  expect(parrafo.querySelector("script")).toBeNull();
  expect(boton.textContent).toBe("Ver más");
  expect(boton.getAttribute("aria-expanded")).toBe("false");

  boton.click();
  expect(parrafo.textContent).toBe(texto.trim());
  expect(boton.textContent).toBe("Ver menos");
  expect(boton.getAttribute("aria-expanded")).toBe("true");

  boton.click();
  expect(parrafo.textContent?.endsWith("…")).toBe(true);
  expect(boton.textContent).toBe("Ver más");
  expect(boton.getAttribute("aria-expanded")).toBe("false");
});

test("pantalla vacía con título, frase y acción", () => {
  const boton = document.createElement("a");
  boton.textContent = "Buscar taller";
  const vacio = crearVacio("Pide un presupuesto.", boton, { icono: "chat", titulo: "Aún no tienes conversaciones" });
  expect(vacio.querySelector(".estado-vacio__titulo")?.textContent).toBe("Aún no tienes conversaciones");
  expect(vacio.textContent).toContain("Pide un presupuesto.");
  expect(vacio.lastElementChild).toBe(boton);
});

test("tabla de Mis pedidos en PC: la acción de cada fila", async () => {
  const { accionDePedido } = await import("../../js/features/orders/pages/pedidos.js");
  const base = { ruta: "/pedido/1", activo: true, pendienteCalificar: false, pedido: null };
  expect(accionDePedido({ ...base, pendienteCalificar: true })).toBe("Calificar");
  expect(accionDePedido({ ...base, pedido: { phase: 4, status: "ready" } })).toBe("Recoger");
  expect(accionDePedido({ ...base, pedido: { phase: 2, status: "in_progress" } })).toBe("Ver seguimiento");
  expect(accionDePedido({ ...base, ruta: "/solicitar/t1" })).toBe("Terminar solicitud");
  expect(accionDePedido({ ...base, ruta: "/chat/s1" })).toBe("Abrir chat");
});

test("modo simulado: entrar como cliente también abre la sesión de Mi perfil", async () => {
  const acceso = await import("../../../apis/api-inicio-sesion/api.mock.js");
  acceso.reiniciarSimulacion();
  acceso.fijarSesionSimulada({ sesion: true, uid: "u-cliente", rol: "client", nombre: "Cliente Simulado" });
  expect(await acceso.getMyProfile()).toMatchObject({ id: "u-cliente", role: "client", full_name: "Cliente Simulado" });
  acceso.fijarSesionSimulada({ sesion: false });
  await expect(acceso.getMyProfile()).rejects.toMatchObject({ code: "not_authenticated" });
});

test("la política de seguridad deja registrar el service worker de la app (PWA sin conexión)", async () => {
  const { readFileSync } = await import("node:fs");
  const html = readFileSync(new URL("../../../index.html", import.meta.url), "utf8");
  const csp = /Content-Security-Policy" content="([^"]+)"/.exec(html)?.[1] ?? "";
  const directiva = (nombre) => csp.split(";").map((d) => d.trim()).find((d) => d.startsWith(`${nombre} `));
  // worker-src gobierna también el service worker: si existe, tiene que incluir 'self'.
  const worker = directiva("worker-src");
  if (worker) expect(worker.split(/\s+/)).toContain("'self'");
  expect(directiva("script-src")?.split(/\s+/)).toContain("'self'");
});
