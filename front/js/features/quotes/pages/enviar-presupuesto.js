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
import { MAX_PRICE, MENSAJE_MAX_PRICE } from "../../../../../apis/lib/validate.js";
import { fechaDeHoy } from "../../../../../apis/api-mixanab/quotes/validar.js";
import { descripcionDelDetalle } from "./presupuesto.js";
import { mostrarAvisoFlotante } from "../../../ui/aviso-flotante.js";
import { validarEnVivo } from "../../../ui/validacion.js";

/**
 * Valida el formulario antes de llamar a la api (la api vuelve a validar).
 * @param {{ monto: string, fecha: string, detalle: string }} valores
 * @param {Date} [ahora]
 * @returns {{ errores: Record<string, string>, datos: { amount_mxn: number, delivery_date: string, detail: Record<string, string> } | null }}
 */
export function validarFormularioPresupuesto(valores, ahora = new Date()) {
  /** @type {Record<string, string>} */
  const errores = {};
  const monto = Number(valores.monto);
  if (monto > MAX_PRICE) {
    errores.monto = MENSAJE_MAX_PRICE;
  } else if (!Number.isFinite(monto) || monto <= 0 || Math.abs(Math.round(monto * 100) - monto * 100) > 1e-6) {
    errores.monto = "Escribe un costo mayor a $0 (máximo 2 decimales).";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valores.fecha) || valores.fecha < fechaDeHoy(ahora)) errores.fecha = "Elige una fecha de hoy en adelante.";
  if (valores.detalle.length > 1500) errores.detalle = "El detalle es demasiado largo.";
  if (Object.keys(errores).length > 0) return { errores, datos: null };
  const detalle = valores.detalle.trim();
  return { errores, datos: { amount_mxn: monto, delivery_date: valores.fecha, detail: detalle ? { descripcion: detalle } : {} } };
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
 * Mueve el error de un campo al contenedor con altura reservada, sin cambiar su id ni su aria.
 * @param {HTMLElement} campo
 */
function reservarError(campo) {
  const error = campo.querySelector(".campo__error");
  if (!error || error.parentElement?.classList.contains("enviar-presupuesto__mensaje")) return;
  error.remove();
  campo.append(crear("div", { clase: "enviar-presupuesto__mensaje" }, [error]));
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

  const { campo: campoMonto, input: monto } = crearPriceInput({ id: "monto", etiqueta: "Costo (MXN)", valor: vigente ? String(vigente.amount_mxn) : "", placeholder: "450", requerido: true });
  // El aviso de límite va a todo el ancho debajo de la fila: no parte el texto en dos columnas.
  const limitePrecio = /** @type {HTMLElement | null} */ (campoMonto.querySelector(".campo__limite"));
  limitePrecio?.remove();
  reservarError(campoMonto);
  const fecha = /** @type {HTMLInputElement} */ (crear("input", { attrs: { class: "enviar-presupuesto__fecha", type: "date", min: fechaDeHoy(), required: true } }));
  const detalle = /** @type {HTMLTextAreaElement} */ (crear("textarea", { attrs: { rows: 4, maxlength: 1500, placeholder: "Ej. Cambio de suela de cuero, costura reforzada y limpieza con nutrición." } }));
  if (vigente) {
    fecha.value = vigente.delivery_date;
    detalle.value = descripcionDelDetalle(vigente.detail ?? {});
  }
  const aviso = crear("div", { attrs: { "aria-live": "assertive" } });
  const enviar = crearBoton(vigente ? "Actualizar presupuesto" : "Enviar presupuesto", { tipo: "submit", icono: "enviar" });

  const campoFecha = crearCampo("fecha", "Entrega", fecha, "calendario");
  const fila = crear("div", { clase: "enviar-presupuesto__fila" }, [campoMonto, campoFecha]);
  const filaMensajes = crear("div", { clase: "enviar-presupuesto__fila-mensajes" }, [limitePrecio]);
  const campos = { monto: campoMonto, fecha: campoFecha, detalle: crearCampo("detalle", "Detalle del trabajo", detalle) };
  validarEnVivo({ monto, fecha, detalle }, () => validarFormularioPresupuesto({ monto: monto.value, fecha: fecha.value, detalle: detalle.value }).errores);

  const formulario = crear(
    "form",
    {
      clase: "enviar-presupuesto__formulario",
      attrs: { novalidate: true },
      on: {
        submit: async (evento) => {
          evento.preventDefault();
          aviso.replaceChildren();
          const { errores, datos } = validarFormularioPresupuesto({ monto: monto.value, fecha: fecha.value, detalle: detalle.value });
          for (const [nombre, contenedor] of Object.entries(campos)) {
            contenedor.classList.toggle("campo--error", nombre in errores);
            const salida = contenedor.querySelector(".campo__error");
            if (salida) salida.textContent = errores[nombre] ?? "";
          }
          if (datos === null) return;
          if (vigente && !(await confirmar({ titulo: "¿Reemplazar el presupuesto?", mensaje: `El de ${formatearMxn(vigente.amount_mxn)} dejará de estar vigente y el cliente verá el nuevo.`, aceptar: "Reemplazar" }))) return;
          enviar.disabled = true;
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
            enviar.disabled = false;
          }
        },
      },
    },
    [
      crear("h2", { clase: "seccion__titulo", texto: vigente ? "Actualizar presupuesto" : "Tu presupuesto" }),
      vigente ? crear("p", { clase: "texto-secundario", texto: `Vigente: ${formatearMxn(vigente.amount_mxn)}. Al enviar uno nuevo, el anterior queda reemplazado.` }) : null,
      fila,
      filaMensajes,
      campos.detalle,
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
