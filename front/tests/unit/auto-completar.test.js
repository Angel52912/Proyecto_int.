// Completado automático de avisos (features/requests/auto-completar.js).
import { jest } from "@jest/globals";
import { listMyNotifications } from "../../../apis/api-mixanab/requests/api.mock.js";
import {
  estado,
  fijarSesionSimulada,
  ID_TALLER_SIMULADO,
  idSimulado,
  notificar,
  reiniciarSimulacion,
  UID_ARTESANO,
  UID_CLIENTE,
} from "../../../apis/api-mixanab/requests/simulacion.js";
import { avisoYaResuelto, avisosDeLaRuta, completarAvisosDeLaPantalla, rutaCoincide } from "../../js/features/requests/auto-completar.js";

describe("completado automático de avisos", () => {
  test("reconoce el destino del aviso y sus subpantallas", () => {
    expect(rutaCoincide("/artesano/chat/r1", "/artesano/chat/r1")).toBe(true);
    expect(rutaCoincide("/artesano/chat/r1", "/artesano/chat/r2")).toBe(false);
    // El formulario de presupuesto de la misma solicitud también cuenta.
    expect(rutaCoincide("/artesano/chat/r1", "/artesano/solicitud/r1")).toBe(true);
    // Pedido y sus subpantallas (recoger, calificar) son la misma vista.
    expect(rutaCoincide("/pedido/o1/recoger", "/pedido/o1")).toBe(true);
    expect(rutaCoincide("/pedido/o1", "/pedido/o1/calificar")).toBe(true);
    expect(rutaCoincide("/presupuesto/q1", "/presupuesto/q2")).toBe(false);
    expect(rutaCoincide(null, "/pedido/o1")).toBe(false);
  });

  test("filtra los avisos que apuntan a la pantalla actual", () => {
    const avisos = [
      { type: "request_received", payload: { request_id: "r1" } },
      { type: "quote_received", payload: { quote_id: "q1", request_id: "r1" } },
      { type: "order_ready", payload: { order_id: "o1" } },
      { type: "desconocido", payload: {} },
    ];
    expect(avisosDeLaRuta(avisos, "/artesano/chat/r1").map((a) => a.type)).toEqual(["request_received"]);
    expect(avisosDeLaRuta(avisos, "/presupuesto/q1").map((a) => a.type)).toEqual(["quote_received"]);
    expect(avisosDeLaRuta(avisos, "/pedido/o1/recoger").map((a) => a.type)).toEqual(["order_ready"]);
    expect(avisosDeLaRuta(avisos, "/principal")).toEqual([]);
  });

  test("sabe cuándo lo anunciado ya se atendió", () => {
    const solicitudes = [
      { id: "open", status: "open" },
      { id: "quoted", status: "quoted" },
      { id: "cancelled", status: "cancelled" },
    ];
    expect(avisoYaResuelto({ type: "request_received", payload: { request_id: "open" } }, { solicitudes })).toBe(false);
    expect(avisoYaResuelto({ type: "request_received", payload: { request_id: "quoted" } }, { solicitudes })).toBe(true);
    expect(avisoYaResuelto({ type: "request_received", payload: { request_id: "cancelled" } }, { solicitudes })).toBe(true);

    const presupuestos = [
      { id: "sent", status: "sent" },
      { id: "accepted", status: "accepted" },
    ];
    expect(avisoYaResuelto({ type: "quote_received", payload: { quote_id: "sent" } }, { presupuestos })).toBe(false);
    expect(avisoYaResuelto({ type: "quote_received", payload: { quote_id: "accepted" } }, { presupuestos })).toBe(true);

    const ordenes = [
      { id: "listo", status: "ready", phase: 4 },
      { id: "entregado", status: "delivered", phase: 4 },
      { id: "avanzado", status: "in_progress", phase: 3 },
    ];
    expect(avisoYaResuelto({ type: "order_ready", payload: { order_id: "listo" } }, { ordenes })).toBe(false);
    expect(avisoYaResuelto({ type: "order_ready", payload: { order_id: "entregado" } }, { ordenes })).toBe(true);
    expect(avisoYaResuelto({ type: "order_phase_changed", payload: { order_id: "avanzado", phase: 2 } }, { ordenes })).toBe(true);
    expect(avisoYaResuelto({ type: "order_phase_changed", payload: { order_id: "avanzado", phase: 3 } }, { ordenes })).toBe(false);
    // Sin datos (por ejemplo, sin red) no se completa nada por error.
    expect(avisoYaResuelto({ type: "request_received", payload: { request_id: "quoted" } })).toBe(false);
  });

  test("marca el aviso de la pantalla y los ya resueltos, y avisa a la navegación", async () => {
    const avisos = [
      { id: "a", type: "quote_received", payload: { quote_id: "q1", request_id: "r1" } }, // pantalla abierta
      { id: "b", type: "request_received", payload: { request_id: "r2" } }, // solicitud ya contestada
      { id: "c", type: "order_ready", payload: { order_id: "o1" } }, // sigue listo: no se toca
    ];
    const leidas = [];
    const deps = {
      avisos: {
        listMyNotifications: async () => avisos,
        listMyRequests: async () => [{ id: "r2", status: "quoted" }],
        markNotificationRead: async (id) => {
          leidas.push(id);
        },
      },
      pedidos: { listMyOrders: async () => [{ id: "o1", status: "ready", phase: 4 }] },
      presupuestos: { getQuote: async (id) => ({ id, status: "sent" }) },
    };
    const alCompletar = jest.fn();
    window.addEventListener("mixanab:avisos-completados", alCompletar);

    const ids = await completarAvisosDeLaPantalla("/presupuesto/q1", deps);

    window.removeEventListener("mixanab:avisos-completados", alCompletar);
    expect(ids.sort()).toEqual(["a", "b"]);
    expect(leidas.sort()).toEqual(["a", "b"]);
    expect(alCompletar).toHaveBeenCalledTimes(1);
  });

  test("sin avisos que completar no marca nada ni avisa", async () => {
    const leidas = [];
    const deps = {
      avisos: {
        listMyNotifications: async () => [{ id: "c", type: "order_ready", payload: { order_id: "o1" } }],
        listMyRequests: async () => [],
        markNotificationRead: async (id) => {
          leidas.push(id);
        },
      },
      pedidos: { listMyOrders: async () => [{ id: "o1", status: "ready", phase: 4 }] },
      presupuestos: { getQuote: async () => null },
    };
    const alCompletar = jest.fn();
    window.addEventListener("mixanab:avisos-completados", alCompletar);

    const ids = await completarAvisosDeLaPantalla("/principal", deps);

    window.removeEventListener("mixanab:avisos-completados", alCompletar);
    expect(ids).toEqual([]);
    expect(leidas).toEqual([]);
    expect(alCompletar).not.toHaveBeenCalled();
  });

  test("con la API simulada, una solicitud ya contestada completa su aviso sin abrir el chat", async () => {
    reiniciarSimulacion();
    fijarSesionSimulada({ rol: "craftsman" });
    const solicitud = {
      id: idSimulado(),
      client_id: UID_CLIENTE,
      workshop_id: ID_TALLER_SIMULADO,
      service_type: "repair",
      description: "Cambio de suela",
      status: "quoted",
      submitted_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };
    estado.solicitudes.push(solicitud);
    notificar(UID_ARTESANO, "request_received", { request_id: solicitud.id });

    const completados = await completarAvisosDeLaPantalla("/artesano/tablero");

    expect(completados).toHaveLength(1);
    expect(await listMyNotifications({ unreadOnly: true })).toEqual([]);
    // El aviso sigue en el historial, pero ya leído.
    const [aviso] = await listMyNotifications();
    expect(aviso).toMatchObject({ type: "request_received", payload: { request_id: solicitud.id } });
    expect(aviso.read_at).not.toBeNull();
  });

  test("con la API simulada, abrir el destino del aviso lo completa", async () => {
    reiniciarSimulacion();
    fijarSesionSimulada({ rol: "client" });
    notificar(UID_CLIENTE, "order_ready", { request_id: idSimulado(), order_id: idSimulado() });
    const [aviso] = await listMyNotifications({ unreadOnly: true });

    const completados = await completarAvisosDeLaPantalla(`/pedido/${aviso.payload.order_id}/recoger`);

    expect(completados).toEqual([aviso.id]);
    expect(await listMyNotifications({ unreadOnly: true })).toEqual([]);
  });
});
