import { abrirTransaccion, actuarComo, cerrarTransaccion, intentar, intentarBorradoStorage, crearUsuarioFactory, desactivarUsuario, crearArchivoStorage } from "../helpers/db.js";

const PERMISO_DENEGADO = "42501";
const UUID_A = "11111111-1111-4111-8111-111111111111";
const UUID_B = "22222222-2222-4222-8222-222222222222";

/** CU-07: fotos del taller (tabla y bucket público workshop-photos). */
describe("workshop_photos y Storage", () => {
  /** @type {import("pg").Client} */
  let c;

  beforeAll(async () => {
    c = await abrirTransaccion();
  });

  afterAll(async () => {
    await cerrarTransaccion(c);
  });

  /** @param {"client" | "craftsman" | "admin" | null} rol */
  const usuarioConRol = crearUsuarioFactory(() => c);

  /**
   * @param {string} owner
   * @param {boolean} [published]
   * @returns {Promise<string>} id del taller
   */
  async function crearTaller(owner, published = false) {
    await c.query("reset role");
    const { rows } = await c.query(
      `insert into public.workshops (owner_id, name, address, colonia, lat, lng, services, hours, price_from, published)
       values ($1, 'Taller', 'Calle 60', 'Centro', 20.96, -89.59, '{repair}', '{"mon":[{"open":"09:00","close":"18:00"}]}', 100, $2) returning id`,
      [owner, published],
    );
    return rows[0].id;
  }

  /**
   * @param {string} taller
   * @param {"profile" | "work"} [kind]
   * @param {string} [uuid]
   */
  const insertarFoto = (taller, kind = "work", uuid = UUID_A) =>
    intentar(c, "insert into public.workshop_photos (workshop_id, path, kind) values ($1, $2, $3) returning id", [taller, `${taller}/${uuid}`, kind]);

  describe("tabla workshop_photos", () => {
    test("el dueño registra, lee y borra sus fotos", async () => {
      const uid = await usuarioConRol("craftsman");
      const taller = await crearTaller(uid);
      await actuarComo(c, uid);
      expect((await insertarFoto(taller)).rows).toHaveLength(1);
      expect((await intentar(c, "select id from public.workshop_photos")).rows).toHaveLength(1);
      const del = await intentar(c, "delete from public.workshop_photos where workshop_id = $1", [taller]);
      expect(del.rowCount).toBe(1);
    });

    test("otro artesano no registra, ve, edita ni borra fotos ajenas", async () => {
      const dueno = await usuarioConRol("craftsman");
      const otro = await usuarioConRol("craftsman");
      const taller = await crearTaller(dueno);
      await actuarComo(c, dueno);
      await insertarFoto(taller);
      await actuarComo(c, otro);
      expect((await insertarFoto(taller, "work", UUID_B)).error?.code).toBe(PERMISO_DENEGADO);
      expect((await intentar(c, "select id from public.workshop_photos")).rows).toEqual([]);
      expect((await intentar(c, "update public.workshop_photos set sort = 5")).rowCount).toBe(0);
      expect((await intentar(c, "delete from public.workshop_photos")).rowCount).toBe(0);
    });

    test("la ruta debe pertenecer al taller (CHECK)", async () => {
      const uid = await usuarioConRol("craftsman");
      const taller = await crearTaller(uid);
      const ajeno = await crearTaller(await usuarioConRol("craftsman"));
      await actuarComo(c, uid);
      const r = await intentar(c, "insert into public.workshop_photos (workshop_id, path) values ($1, $2)", [taller, `${ajeno}/${UUID_A}`]);
      const sinUuid = await intentar(c, "insert into public.workshop_photos (workshop_id, path) values ($1, $2)", [taller, `${taller}/foto.png`]);
      expect(r.error?.code).toBe("23514");
      expect(sinUuid.error?.code).toBe("23514");
    });

    test("solo una foto de perfil por taller", async () => {
      const uid = await usuarioConRol("craftsman");
      const taller = await crearTaller(uid);
      await actuarComo(c, uid);
      await insertarFoto(taller, "profile", UUID_A);
      expect((await insertarFoto(taller, "profile", UUID_B)).error?.code).toBe("23505");
    });

    test("máximo 10 fotos de trabajos: la 11 falla con limit_reached", async () => {
      const uid = await usuarioConRol("craftsman");
      const taller = await crearTaller(uid);
      await actuarComo(c, uid);
      for (let i = 0; i < 10; i++) {
        const uuid = `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
        expect((await insertarFoto(taller, "work", uuid)).error).toBeNull();
      }
      expect((await insertarFoto(taller, "work", UUID_B)).error?.message).toContain("limit_reached");
      // El perfil no cuenta para el límite de trabajos.
      expect((await insertarFoto(taller, "profile", UUID_A)).error).toBeNull();
    });

    test("el artesano solo puede cambiar sort", async () => {
      const uid = await usuarioConRol("craftsman");
      const taller = await crearTaller(uid);
      await actuarComo(c, uid);
      await insertarFoto(taller);
      expect((await intentar(c, "update public.workshop_photos set sort = 3")).rowCount).toBe(1);
      expect((await intentar(c, "update public.workshop_photos set path = path || 'x'")).error?.code).toBe(PERMISO_DENEGADO);
      expect((await intentar(c, "update public.workshop_photos set kind = 'profile'")).error?.code).toBe(PERMISO_DENEGADO);
    });

    test("el cliente ve las fotos de talleres publicados y no las de borradores; no escribe", async () => {
      const cliente = await usuarioConRol("client");
      const publicado = await crearTaller(await usuarioConRol("craftsman"), true);
      const borrador = await crearTaller(await usuarioConRol("craftsman"));
      await c.query("insert into public.workshop_photos (workshop_id, path) values ($1, $2), ($3, $4)", [
        publicado,
        `${publicado}/${UUID_A}`,
        borrador,
        `${borrador}/${UUID_A}`,
      ]);
      await actuarComo(c, cliente);
      const sel = await intentar(c, "select workshop_id from public.workshop_photos where workshop_id = any($1::uuid[])", [[publicado, borrador]]);
      expect(sel.rows).toEqual([{ workshop_id: publicado }]);
      expect((await insertarFoto(publicado, "work", UUID_B)).error?.code).toBe(PERMISO_DENEGADO);
      expect((await intentar(c, "delete from public.workshop_photos")).rowCount).toBe(0);
    });

    test.each([
      ["admin", "admin"],
      ["usuario sin rol", null],
    ])("%s no ve ni escribe fotos", async (_nombre, rol) => {
      const uid = await usuarioConRol(/** @type {any} */ (rol));
      const taller = await crearTaller(await usuarioConRol("craftsman"), true);
      await c.query("insert into public.workshop_photos (workshop_id, path) values ($1, $2)", [taller, `${taller}/${UUID_A}`]);
      await actuarComo(c, uid);
      expect((await intentar(c, "select * from public.workshop_photos")).rows).toEqual([]);
      expect((await insertarFoto(taller, "work", UUID_B)).error?.code).toBe(PERMISO_DENEGADO);
    });

    test("un artesano desactivado no registra fotos", async () => {
      const uid = await usuarioConRol("craftsman");
      const taller = await crearTaller(uid);
      await desactivarUsuario(c, uid);
      await actuarComo(c, uid);
      expect((await insertarFoto(taller)).error?.code).toBe(PERMISO_DENEGADO);
    });

    test("anónimo no tiene acceso", async () => {
      await actuarComo(c, null);
      expect((await intentar(c, "select * from public.workshop_photos")).error?.code).toBe(PERMISO_DENEGADO);
    });
  });

  describe("set_workshop_profile_photo", () => {
    /** @param {string} id */
    const promover = (id) => intentar(c, "select id, path, kind, sort from public.set_workshop_profile_photo($1)", [id]);

    test("el dueño promueve una foto de trabajo y la anterior de perfil vuelve a trabajo", async () => {
      const uid = await usuarioConRol("craftsman");
      const taller = await crearTaller(uid);
      await actuarComo(c, uid);
      const anterior = (await insertarFoto(taller, "profile", UUID_A)).rows[0].id;
      const elegida = (await insertarFoto(taller, "work", UUID_B)).rows[0].id;
      expect((await intentar(c, "update public.workshop_photos set sort = 4 where id = $1", [elegida])).error).toBeNull();

      const r = await promover(elegida);
      expect(r.error).toBeNull();
      expect(r.rows).toEqual([{ id: elegida, path: `${taller}/${UUID_B}`, kind: "profile", sort: 4 }]);

      const fotos = await intentar(c, "select id, path, kind, sort from public.workshop_photos where workshop_id = $1 order by sort", [taller]);
      expect(fotos.rows).toEqual([
        { id: anterior, path: `${taller}/${UUID_A}`, kind: "work", sort: 0 },
        { id: elegida, path: `${taller}/${UUID_B}`, kind: "profile", sort: 4 },
      ]);
      const perfiles = await intentar(c, "select count(*)::int as n from public.workshop_photos where workshop_id = $1 and kind = 'profile'", [taller]);
      expect(perfiles.rows[0].n).toBe(1);
    });

    test("promover la foto que ya es de perfil es idempotente", async () => {
      const uid = await usuarioConRol("craftsman");
      const taller = await crearTaller(uid);
      await actuarComo(c, uid);
      const perfil = (await insertarFoto(taller, "profile", UUID_A)).rows[0].id;
      const trabajo = (await insertarFoto(taller, "work", UUID_B)).rows[0].id;

      const r = await promover(perfil);
      expect(r.error).toBeNull();
      expect(r.rows).toEqual([{ id: perfil, path: `${taller}/${UUID_A}`, kind: "profile", sort: 0 }]);
      const fotos = await intentar(c, "select id, kind from public.workshop_photos where workshop_id = $1 order by sort", [taller]);
      expect(fotos.rows).toEqual([
        { id: perfil, kind: "profile" },
        { id: trabajo, kind: "work" },
      ]);
    });

    test("otro artesano y un cliente no pueden promover fotos ajenas", async () => {
      const dueno = await usuarioConRol("craftsman");
      const taller = await crearTaller(dueno);
      await actuarComo(c, dueno);
      const foto = (await insertarFoto(taller, "work", UUID_B)).rows[0].id;

      for (const rol of ["craftsman", "client"]) {
        await actuarComo(c, await usuarioConRol(rol));
        expect(/forbidden|not_found/.test((await promover(foto)).error?.message ?? "")).toBe(true);
      }
      await actuarComo(c, dueno);
      expect((await intentar(c, "select kind from public.workshop_photos where id = $1", [foto])).rows).toEqual([{ kind: "work" }]);
    });

    test("el dueño de un taller suspendido recibe forbidden", async () => {
      const uid = await usuarioConRol("craftsman");
      const taller = await crearTaller(uid);
      await actuarComo(c, uid);
      const foto = (await insertarFoto(taller, "work", UUID_B)).rows[0].id;

      await c.query("reset role");
      await c.query("update public.workshops set suspended = true where id = $1", [taller]);
      await actuarComo(c, uid);
      expect((await promover(foto)).error?.message).toContain("forbidden");

      await c.query("reset role");
      await c.query("update public.workshops set suspended = false where id = $1", [taller]);
    });
  });

  describe("bucket workshop-photos", () => {
    /** @param {string} ruta */
    const subir = (ruta) => intentar(c, "insert into storage.objects (bucket_id, name) values ('workshop-photos', $1)", [ruta]);

    test("configuración: público, 5 MB y solo jpeg, png o webp", async () => {
      await c.query("reset role");
      const { rows } = await c.query("select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'workshop-photos'");
      expect(rows.map((r) => ({ ...r, file_size_limit: Number(r.file_size_limit) }))).toEqual([{ public: true, file_size_limit: 5242880, allowed_mime_types: ["image/jpeg", "image/png", "image/webp"] }]);
    });

    test("el dueño sube y borra archivos en la carpeta de su taller", async () => {
      const uid = await usuarioConRol("craftsman");
      const taller = await crearTaller(uid);
      await actuarComo(c, uid);
      expect((await subir(`${taller}/${UUID_A}`)).error).toBeNull();
      const del = await intentarBorradoStorage(c, "delete from storage.objects where bucket_id = 'workshop-photos' and name = $1", [`${taller}/${UUID_A}`]);
      expect(del.rowCount).toBe(1);
    });

    test("otro artesano no sube ni borra en la carpeta de un taller ajeno", async () => {
      const dueno = await usuarioConRol("craftsman");
      const otro = await usuarioConRol("craftsman");
      const taller = await crearTaller(dueno);
      await crearArchivoStorage(c, "workshop-photos", `${taller}/${UUID_A}`);
      await actuarComo(c, otro);
      expect((await subir(`${taller}/${UUID_B}`)).error?.code).toBe(PERMISO_DENEGADO);
      const del = await intentarBorradoStorage(c, "delete from storage.objects where bucket_id = 'workshop-photos'");
      expect(del.rowCount).toBe(0);
    });

    test.each([
      ["sin carpeta", "foto.png"],
      ["carpeta que no es uuid", "no-es-uuid/foto.png"],
      ["carpeta de un taller inexistente", `${UUID_B}/${UUID_A}`],
    ])("rutas inválidas se rechazan sin error de casteo: %s", async (_nombre, ruta) => {
      const uid = await usuarioConRol("craftsman");
      await crearTaller(uid);
      await actuarComo(c, uid);
      expect((await subir(ruta)).error?.code).toBe(PERMISO_DENEGADO);
    });

    test.each([
      ["cliente", "client"],
      ["admin", "admin"],
      ["usuario sin rol", null],
    ])("%s no sube archivos", async (_nombre, rol) => {
      const uid = await usuarioConRol(/** @type {any} */ (rol));
      const taller = await crearTaller(await usuarioConRol("craftsman"), true);
      await actuarComo(c, uid);
      expect((await subir(`${taller}/${UUID_A}`)).error?.code).toBe(PERMISO_DENEGADO);
    });

    test("un artesano desactivado no sube archivos", async () => {
      const uid = await usuarioConRol("craftsman");
      const taller = await crearTaller(uid);
      await desactivarUsuario(c, uid);
      await actuarComo(c, uid);
      expect((await subir(`${taller}/${UUID_A}`)).error?.code).toBe(PERMISO_DENEGADO);
    });

    test("anónimo no sube archivos", async () => {
      const uid = await usuarioConRol("craftsman");
      const taller = await crearTaller(uid);
      await actuarComo(c, null);
      expect((await subir(`${taller}/${UUID_A}`)).error?.code).toBe(PERMISO_DENEGADO);
    });

    test("el bucket solo tiene una política de lectura: la del dueño del taller en su carpeta (0022); no hay listado general", async () => {
      await c.query("reset role");
      const { rows } = await c.query(
        `select policyname, roles::text as roles, qual from pg_policies
          where schemaname = 'storage' and tablename = 'objects' and cmd in ('SELECT', 'ALL')
            and qual ilike '%workshop-photos%'`,
      );
      // La lectura pública sigue siendo por URL (bucket público). La política exige ser el dueño del taller de esa carpeta.
      expect(rows.map((r) => r.policyname)).toEqual(["workshop_photos_storage_select_owner"]);
      expect(rows[0].roles).toContain("authenticated");
      expect(rows[0].roles).not.toContain("anon");
      expect(rows[0].qual).toContain("owns_workshop");
    });
  });
});
