// 19 · Enviar presupuesto (Artesano, CU-04): fotos y descripción de la solicitud, costo, entrega y detalle.
// Si ya hay un presupuesto vigente, el mismo formulario lo actualiza (A2).
import { crearAvatar } from "../../auth/avatar.js";
import { NOMBRE_SERVICIO } from "../../map/componentes.js";
import { api as apiSolicitudes } from "../../requests/index.js";
import { folio } from "../../chat/pages/chat.js";
import { ESTADO_SOLICITUD } from "../../orders/fases.js";
import { formatearMxn } from "../../../lib/money.js";
import { confirmar } from "../../../ui/confirmar.js";
import { crear, enlace, irSinRegreso } from "../../../ui/dom.js";
import { cargarEn } from "../../../ui/estados.js";
import { crearFoto } from "../../../ui/foto.js";
import { icono } from "../../../ui/iconos.js";
import { crearBoton, crearInsignia, crearPantalla } from "../../../ui/layout.js";
import { mensajeDeError } from "../../../ui/mensajes.js";
import { crearPriceInput } from "../../../ui/price-input.js";
import { api } from "../index.js";
import { fechaDeHoy } from "../../../../../apis/api-mixanab/quotes/validar.js";
import { conBloqueo, conectarFecha, hoyISO, REGLAS, validarFecha, validarMonto, validarTexto } from "../../../lib/reglas-pedidos.js";
import { descripcionDelDetalle } from "./presupuesto.js";
import { mostrarAvisoFlotante } from "../../../ui/aviso-flotante.js";
import { mostrarErrorCampo, validarEnVivo } from "../../../ui/validacion.js";

/**
 * Valida el formulario antes de llamar a la api (la api vuelve a validar).
 * `ahora` existe para pruebas deterministas; sin él, "hoy" se calcula en la zona de Mérida.
 * @param {{ monto: string, fecha: string, detalle: string }} valores
 * @param {Date} [ahora]
 * @returns {{ errores: Record<string, string>, datos: { amount_mxn: number, delivery_date: string, detail: Record<string, string> } | null }}
 */
export function validarFormularioPresupuesto(valores, ahora) {
  /** @type {Record<string, string>} */
  const errores = {};
  const hoy = ahora ? fechaDeHoy(ahora) : hoyISO();
  const fecha = validarFecha(valores.fecha, { hoy });
  if (!fecha.ok) errores.fecha = fecha.mensaje;
  const monto = validarMonto(valores.monto);
  if (!monto.ok) errores.monto = monto.mensaje;
  const detalle = validarTexto(valores.detalle, { max: REGLAS.NOTA_MAX, nombre: "La nota" });
  if (!detalle.ok) errores.detalle = detalle.mensaje;
  if (!fecha.ok || !monto.ok || !detalle.ok) return { errores, datos: null };
  return {
    errores,
    datos: {
      amount_mxn: monto.valor,
      delivery_date: valores.fecha,
      detail: detalle.valor ? { descripcion: detalle.valor } : {},
    },
  };
}

/**
 * @param {string} id
 * @param {string} etiqueta
 * @param {HTMLElement} control
 * @param {string} [iconoNombre]
 */
function crearCampo(id, etiqueta, control, iconoNombre) {
  control.id = id;
  const error = crear("span", { clase: "campo__error", attrs: { id: `${id}-error`, "aria-live": "polite" } });
  control.setAttribute("aria-describedby", `${id}-error`);
  const controlConIcono = iconoNombre ? crear("div", { clase: "field-icon" }, [icono(iconoNombre, { tam: 18 }), control]) : control;
  return crear("div", { clase: "campo" }, [
    crear("label", { texto: etiqueta, attrs: { for: id } }),
    controlConIcono,
    crear("div", { clase: "enviar-presupuesto__mensaje" }, [error]),
  ]);
}

/**
 * Campo de fecha con ayuda y error propios (los usa `conectarFecha`).
 * @param {HTMLInputElement} control
 * @returns {{ campo: HTMLElement, ayuda: HTMLElement, error: HTMLElement }}
 */
function crearCampoFecha(control) {
  const id = "fecha";
  control.id = id;
  const ayuda = crear("p", { clase: "campo__ayuda", attrs: { id: `${id}-ayuda` } });
  const error = crear("p", { clase: "campo__error", attrs: { id: `${id}-error`, "aria-live": "polite" } });
  control.setAttribute("aria-describedby", `${id}-ayuda ${id}-error`);
  return {
    campo: crear("div", { clase: "campo" }, [
      crear("label", { texto: "Entrega", attrs: { for: id } }),
      crear("div", { clase: "field-icon" }, [icono("calendario", { tam: 18 }), control]),
      crear("div", { clase: "enviar-presupuesto__mensaje" }, [ayuda, error]),
    ]),
    ayuda,
    error,
  };
}

/**
 * Agrupa error y aviso de un campo en un contenedor de una sola línea, sin cambiar ids ni aria.
 * @param {HTMLElement} campo
 */
function reservarMensajes(campo) {
  const mensajes = Array.from(campo.children).filter((hijo) => hijo.classList.contains("campo__error") || hijo.classList.contains("campo__limite"));
  if (mensajes.length === 0) return;
  const contenedor = crear("div", { clase: "enviar-presupuesto__mensaje" });
  campo.append(contenedor);
  for (const mensaje of mensajes) contenedor.append(mensaje);
}

/** @param {{ solicitud: any, vigente: any | null }} datos */
function pintar({ solicitud, vigente }) {
  const estado = ESTADO_SOLICITUD[solicitud.status] ?? ESTADO_SOLICITUD.open;
  const editable = solicitud.status === "open" || solicitud.status === "quoted";
  const cliente = solicitud.counterpart?.full_name ?? "Cliente";

  const cabecera = [
    crear(
      "div",
      { clase: "galeria" },
      solicitud.photos.length === 0 ? [crearFoto(null, "Sin fotos")] : solicitud.photos.map((/** @type {any} */ f, /** @type {number} */ i) => crearFoto(f.url, `Foto ${i + 1} del calzado`)),
    ),
    crear("div", { clase: "tarjeta" }, [
      crear("div", { clase: "fila-entre" }, [
        crear("div", { clase: "chat-contraparte" }, [crearAvatar({ nombre: cliente, avatarPath: solicitud.counterpart?.avatar_path, clase: "avatar--chico" }), crear("strong", { texto: cliente })]),
        crearInsignia(NOMBRE_SERVICIO[/** @type {"repair" | "cleaning"} */ (solicitud.service_type)], "cuero"),
      ]),
      crear("p", { clase: "tarjeta__detalle enviar-presupuesto__descripcion", texto: solicitud.description }),
    ]),
  ];

  if (!editable) {
    return [
      ...cabecera,
      crear("div", { clase: "aviso aviso--miel" }, [crear("p", { texto: `Esta solicitud está ${estado.texto.toLowerCase()}. Ya no admite presupuestos.` })]),
      enlace(`/artesano/chat/${solicitud.id}`, { clase: "boton boton--secundario boton--bloque", texto: "Abrir chat" }),
    ];
  }

  const { campo: campoMonto, input: monto } = crearPriceInput({ id: "monto", etiqueta: "Costo (MXN)", valor: vigente ? String(vigente.amount_mxn) : "", sustantivo: "costo", requerido: true });
  reservarMensajes(campoMonto);
  const fecha = /** @type {HTMLInputElement} */ (crear("input", { attrs: { class: "enviar-presupuesto__fecha", type: "date", required: true } }));
  const detalle = /** @type {HTMLTextAreaElement} */ (crear("textarea", { attrs: { rows: 4, maxlength: REGLAS.NOTA_MAX, placeholder: "Ej. Cambio de suela de cuero, costura reforzada y limpieza con nutrición." } }));
  if (vigente) {
    fecha.value = vigente.delivery_date;
    detalle.value = descripcionDelDetalle(vigente.detail ?? {});
  }
  const aviso = crear("div", { attrs: { "aria-live": "assertive" } });
  const enviar = crearBoton(vigente ? "Actualizar presupuesto" : "Enviar presupuesto", { tipo: "submit", icono: "enviar" });

  const { campo: campoFecha, ayuda: ayudaFecha, error: errorFecha } = crearCampoFecha(fecha);
  const revisarFecha = conectarFecha(fecha, { ayudaEl: ayudaFecha, mensajeEl: errorFecha });
  const campoDetalle = crearCampo("detalle", "Detalle del trabajo", detalle);
  const fila = crear("div", { clase: "enviar-presupuesto__fila" }, [campoMonto, campoFecha]);
  const vivo = validarEnVivo({ monto, detalle }, () => validarFormularioPresupuesto({ monto: monto.value, fecha: fecha.value, detalle: detalle.value }).errores);

  const formulario = crear(
    "form",
    {
      clase: "enviar-presupuesto__formulario",
      attrs: { novalidate: true },
      on: {
        submit: async (evento) => {
          evento.preventDefault();
          aviso.replaceChildren();
          const valores = { monto: monto.value, fecha: fecha.value, detalle: detalle.value };
          const { errores, datos } = validarFormularioPresupuesto(valores);
          revisarFecha();
          mostrarErrorCampo(monto, errores.monto ?? "");
          mostrarErrorCampo(fecha, errores.fecha ?? "");
          mostrarErrorCampo(detalle, errores.detalle ?? "");
          if (datos === null) {
            for (const clave of Object.keys(errores)) vivo.tocados.add(clave);
            const primero = [
              { mensaje: errores.monto, control: monto },
              { mensaje: errores.fecha, control: fecha },
              { mensaje: errores.detalle, control: detalle },
            ].find((campo) => Boolean(campo.mensaje))?.control;
            primero?.focus();
            return;
          }
          if (vigente && !(await confirmar({ titulo: "¿Reemplazar el presupuesto?", mensaje: `El de ${formatearMxn(vigente.amount_mxn)} dejará de estar vigente y el cliente verá el nuevo.`, aceptar: "Reemplazar" }))) return;
          await conBloqueo(enviar, async () => {
            try {
              await api.sendQuote(solicitud.id, datos);
              mostrarAvisoFlotante("Presupuesto enviado al cliente.");
              irSinRegreso(`/artesano/chat/${solicitud.id}`);
            } catch (error) {
              aviso.replaceChildren(
                crear("p", {
                  clase: "aviso aviso--error",
                  attrs: { role: "alert" },
                  texto: mensajeDeError(error, { invalid_state: "Esta solicitud ya no admite presupuestos.", forbidden: "Tu taller está suspendido. No puedes enviar presupuestos." }),
                }),
              );
            }
          });
        },
      },
    },
    [
      crear("h2", { clase: "seccion__titulo", texto: vigente ? "Actualizar presupuesto" : "Tu presupuesto" }),
      vigente ? crear("p", { clase: "texto-secundario", texto: `Vigente: ${formatearMxn(vigente.amount_mxn)}. Al enviar uno nuevo, el anterior queda reemplazado.` }) : null,
      fila,
      campoDetalle,
      aviso,
      crear("div", { clase: "acciones" }, [
        enlace(`/artesano/chat/${solicitud.id}`, { clase: "boton boton--secundario boton--chico", texto: "Abrir chat con el cliente" }),
        enviar,
      ]),
    ],
  );
  return [...cabecera, formulario];
}

/** @param {import("../../../router.js").Contexto} contexto */
export async function renderEnviarPresupuesto({ params }) {
  const contenido = crear("div", { clase: "enviar-presupuesto__contenido" });
  const pantalla = crearPantalla({ titulo: `Solicitud ${folio(params.requestId)}`, volver: "/artesano/solicitudes", clase: "enviar-presupuesto" }, [contenido]);
  cargarEn(
    contenido,
    async () => {
      const [solicitud, presupuestos] = await Promise.all([apiSolicitudes.getRequest(params.requestId), api.listQuotes(params.requestId)]);
      return { solicitud, vigente: presupuestos.find((p) => p.status === "sent") ?? null };
    },
    pintar,
    { not_found: "No encontramos esta solicitud.", invalid_input: "No encontramos esta solicitud." },
  );
  return pantalla;
}
