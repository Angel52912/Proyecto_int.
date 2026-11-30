import { jest } from "@jest/globals";

jest.unstable_mockModule("../../../apis/supabaseClient.js", () => ({ obtenerCliente: () => ({}) }));
const real = await import("../../../apis/api-mixanab/workshop/api.js");
const mock = await import("../../../apis/api-mixanab/workshop/api.mock.js");
const { validarHorario } = await import("../../../apis/api-mixanab/workshop/validar.js");

const FUNCIONES_DEL_CONTRATO = [
  "getMyWorkshop",
  "saveMyWorkshop",
  "publishMyWorkshop",
  "unpublishMyWorkshop",
  "addWorkshopPhoto",
  "removeWorkshopPhoto",
  "setWorkshopProfilePhoto",
];

const HORARIO = { mon: [{ open: "09:00", close: "18:00" }], sat: [{ open: "09:00", close: "14:00" }] };
const COMPLETO = {
  name: "Taller El Cuero",
  address: "Calle 60 #123",
  colonia: "Centro",
  lat: 20.9674,
  lng: -89.5926,
  services: ["repair"],
  hours: HORARIO,
  price_from: 150,
};
const FOTO = { type: "image/jpeg", size: 1000 };

/** @param {Promise<unknown>} promesa @returns {Promise<string>} */
async function codigoDe(promesa) {
  try {
    await promesa;
  } catch (error) {
    return /** @type {any} */ (error).code;
  }
  return "sin_error";
}

beforeEach(() => {
  mock.reiniciarSimulacion();
});

describe("workshop: contrato", () => {
  test.each(FUNCIONES_DEL_CONTRATO)("real y simulado exportan %s", (nombre) => {
    expect(typeof real[nombre]).toBe("function");
    expect(typeof mock[nombre]).toBe("function");
  });
});

describe("workshop/api.mock.js", () => {
  test("sin taller devuelve null; guardar crea el borrador", async () => {
    expect(await mock.getMyWorkshop()).toBeNull();
    const taller = await mock.saveMyWorkshop({ name: "  Mi taller " });
    expect(taller).toMatchObject({ name: "Mi taller", published: false, services: [], photos: [] });
    expect((await mock.getMyWorkshop())?.name).toBe("Mi taller");
  });

  test("descripción opcional: se recorta, vacía la borra y más de 500 caracteres es invalid_input", async () => {
    expect((await mock.saveMyWorkshop({ name: "Mi taller" })).description).toBeNull();
    expect((await mock.saveMyWorkshop({ description: "  Reparamos calzado de piel. " })).description).toBe("Reparamos calzado de piel.");
    expect((await mock.saveMyWorkshop({ description: "   " })).description).toBeNull();
    expect(await codigoDe(mock.saveMyWorkshop({ description: "a".repeat(501) }))).toBe("invalid_input");
    expect(await codigoDe(mock.saveMyWorkshop({ description: /** @type {any} */ (42) }))).toBe("invalid_input");
  });

  test("A1: publicar incompleto devuelve los campos faltantes sin lanzar", async () => {
    await mock.saveMyWorkshop({ name: "Mi taller" });
    expect(await mock.publishMyWorkshop()).toEqual({
      published: false,
      missing: ["address", "colonia", "location", "services", "hours", "price_from"],
    });
  });

  test("publicar completo y retirar del mapa", async () => {
    await mock.saveMyWorkshop(COMPLETO);
    expect(await mock.publishMyWorkshop()).toEqual({ published: true, missing: [] });
    expect((await mock.getMyWorkshop())?.published).toBe(true);
    expect(await mock.unpublishMyWorkshop()).toEqual({ published: false, missing: [] });
  });

  test("un horario sin rangos no cuenta para publicar", async () => {
    await mock.saveMyWorkshop({ ...COMPLETO, hours: { mon: [] } });
    expect((await mock.publishMyWorkshop()).missing).toEqual(["hours"]);
  });

  test("no deja incompleto un taller ya publicado", async () => {
    await mock.saveMyWorkshop(COMPLETO);
    await mock.publishMyWorkshop();
    expect(await codigoDe(mock.saveMyWorkshop({ services: [] }))).toBe("invalid_input");
  });

  test.each([
    ["sin campos", {}],
    ["campo desconocido", { published: true }],
    ["nombre vacío", { name: " " }],
    ["precio 0", { price_from: 0 }],
    ["lat sin lng", { lat: 20 }],
    ["servicio inválido", { services: ["otro"] }],
    ["servicios repetidos", { services: ["repair", "repair"] }],
    ["código postal inválido", { postal_code: "977" }],
    ["horario con día inválido", { hours: { xxx: [] } }],
  ])("rechaza %s con invalid_input", async (_n, datos) => {
    expect(await codigoDe(mock.saveMyWorkshop(/** @type {any} */ (datos)))).toBe("invalid_input");
  });

  test("fotos: perfil reemplaza al anterior y trabajos tienen límite de 10", async () => {
    await mock.saveMyWorkshop({ name: "Mi taller" });
    const a = await mock.addWorkshopPhoto(FOTO, "profile");
    const b = await mock.addWorkshopPhoto(FOTO, "profile");
    expect((await mock.getMyWorkshop())?.photos.map((f) => f.id)).toEqual([b.id]);
    expect(a.id).not.toBe(b.id);
    for (let i = 0; i < 10; i++) await mock.addWorkshopPhoto(FOTO, "work");
    expect(await codigoDe(mock.addWorkshopPhoto(FOTO, "work"))).toBe("limit_reached");
  });

  test("fotos: rechaza tipo, tamaño y kind inválidos; sin taller es not_found", async () => {
    expect(await codigoDe(mock.addWorkshopPhoto(FOTO, "work"))).toBe("not_found");
    await mock.saveMyWorkshop({ name: "Mi taller" });
    expect(await codigoDe(mock.addWorkshopPhoto({ type: "image/svg+xml", size: 10 }, "work"))).toBe("invalid_input");
    expect(await codigoDe(mock.addWorkshopPhoto({ type: "image/png", size: 6 * 1024 * 1024 }, "work"))).toBe("invalid_input");
    expect(await codigoDe(mock.addWorkshopPhoto(FOTO, /** @type {any} */ ("otra")))).toBe("invalid_input");
  });

  test("removeWorkshopPhoto borra la foto y not_found si no existe", async () => {
    await mock.saveMyWorkshop({ name: "Mi taller" });
    const foto = await mock.addWorkshopPhoto(FOTO, "work");
    await mock.removeWorkshopPhoto(foto.id);
    expect((await mock.getMyWorkshop())?.photos).toEqual([]);
    expect(await codigoDe(mock.removeWorkshopPhoto(foto.id))).toBe("not_found");
  });

  test("setWorkshopProfilePhoto: la anterior pasa a work y la elegida conserva id, path y sort", async () => {
    await mock.saveMyWorkshop({ name: "Mi taller" });
    const perfil = await mock.addWorkshopPhoto(FOTO, "profile");
    const trabajo = await mock.addWorkshopPhoto(FOTO, "work");

    const resultado = await mock.setWorkshopProfilePhoto(trabajo.id);
    expect(resultado).toMatchObject({ id: trabajo.id, path: trabajo.path, sort: trabajo.sort, kind: "profile", url: trabajo.url });
    const fotos = (await mock.getMyWorkshop())?.photos ?? [];
    expect(fotos.map((f) => [f.id, f.kind, f.sort])).toEqual([
      [perfil.id, "work", perfil.sort],
      [trabajo.id, "profile", trabajo.sort],
    ]);
    expect(fotos[1].path).toBe(trabajo.path);

    // Idempotente: repetir la llamada no cambia nada.
    expect(await mock.setWorkshopProfilePhoto(trabajo.id)).toEqual(resultado);
    expect((await mock.getMyWorkshop())?.photos.map((f) => f.kind)).toEqual(["work", "profile"]);
  });

  test("setWorkshopProfilePhoto: sin taller o con id ajeno es not_found", async () => {
    expect(await codigoDe(mock.setWorkshopProfilePhoto("otro"))).toBe("not_found");
    await mock.saveMyWorkshop({ name: "Mi taller" });
    await mock.addWorkshopPhoto(FOTO, "profile");
    expect(await codigoDe(mock.setWorkshopProfilePhoto("00000000-0000-4000-8000-000000000099"))).toBe("not_found");
  });

  test("setWorkshopProfilePhoto: id vacío o no texto es invalid_input", async () => {
    expect(await codigoDe(mock.setWorkshopProfilePhoto(""))).toBe("invalid_input");
    expect(await codigoDe(mock.setWorkshopProfilePhoto(/** @type {any} */ (42)))).toBe("invalid_input");
  });

  test("setWorkshopProfilePhoto: anónimo y cliente no pueden; suspendido es forbidden", async () => {
    await mock.saveMyWorkshop({ name: "Mi taller" });
    const foto = await mock.addWorkshopPhoto(FOTO, "work");

    mock.fijarSesionSimulada({ sesion: false });
    expect(await codigoDe(mock.setWorkshopProfilePhoto(foto.id))).toBe("not_authenticated");
    mock.fijarSesionSimulada({ sesion: true, rol: "client" });
    expect(await codigoDe(mock.setWorkshopProfilePhoto(foto.id))).toBe("forbidden");

    mock.fijarSesionSimulada({ rol: "craftsman" });
    const taller = await mock.getMyWorkshop();
    mock.fijarDatosMiTallerSimulados({ taller: { ...taller, suspended: true } });
    expect(await codigoDe(mock.setWorkshopProfilePhoto(foto.id))).toBe("forbidden");
    expect((await mock.getMyWorkshop())?.photos[0].kind).toBe("work");
  });

  test("roles: anónimo, cliente, sin rol, admin y desactivado", async () => {
    mock.fijarSesionSimulada({ sesion: false });
    expect(await codigoDe(mock.getMyWorkshop())).toBe("not_authenticated");
    expect(await codigoDe(mock.saveMyWorkshop({ name: "X" }))).toBe("not_authenticated");
    for (const rol of ["client", "admin", null]) {
      mock.fijarSesionSimulada({ sesion: true, rol });
      expect(await mock.getMyWorkshop()).toBeNull();
      expect(await codigoDe(mock.saveMyWorkshop({ name: "X" }))).toBe("forbidden");
      expect(await codigoDe(mock.publishMyWorkshop())).toBe("forbidden");
    }
    mock.fijarSesionSimulada({ rol: "craftsman", activo: false });
    expect(await codigoDe(mock.saveMyWorkshop({ name: "X" }))).toBe("inactive_user");
  });
});

describe("validarHorario", () => {
  test.each([
    [{}, true],
    [HORARIO, true],
    [{ mon: [{ open: "09:00", close: "13:00" }, { open: "15:00", close: "19:00" }] }, true],
    [{ mon: [{ open: "18:00", close: "09:00" }] }, false],
    [{ mon: [{ open: "9:00", close: "18:00" }] }, false],
    [{ mon: [{ open: "09:00", close: "24:00" }] }, false],
    [{ mon: [{ open: "09:00", close: "18:00", extra: 1 }] }, false],
    [{ mon: [{ open: "01:00", close: "02:00" }, { open: "03:00", close: "04:00" }, { open: "05:00", close: "06:00" }] }, false],
    [{ lunes: [] }, false],
    [[], false],
    [null, false],
  ])("%j es %s", (horario, esperado) => {
    expect(validarHorario(horario)).toBe(esperado);
  });
});
