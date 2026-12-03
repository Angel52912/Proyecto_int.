// 03 · Verificación (CU-01): pantalla propia en `/acceso/codigo`, con el mismo marco visual del acceso.
import { crear, ir } from "../../../ui/dom.js";
import { datosAcceso } from "../flujo.js";
import { crearMarcoAcceso } from "./bienvenida.js";
import { crearPasoCodigo } from "./codigo.js";

/**
 * Pantalla del código de 6 dígitos. Al enviar el código desde `/acceso/crear` o `/acceso/entrar`
 * se llega aquí, así el paso de verificación no rebota a `/acceso`.
 * @returns {Node}
 */
export function renderCodigo() {
  const { correo } = datosAcceso();
  if (correo === "") {
    // Sin correo pendiente no hay nada que verificar: se vuelve al acceso.
    ir("/acceso");
    return crear("div");
  }

  const paso = crearPasoCodigo({
    correo,
    onCambiarCorreo: () => ir("/acceso"),
  });

  return crearMarcoAcceso(
    crear("div", { clase: "tw" }, [
      crear("div", { clase: "ticket acceso__ticket" }, [
        crear("span", { clase: "eyelet", attrs: { "aria-hidden": "true" } }),
        crear("div", { clase: "acceso__pasos-caja" }, [
          crear("div", { clase: "acceso__paso acceso__paso--entra", attrs: { "data-paso": "code" } }, [paso.nodo]),
        ]),
      ]),
    ]),
    "Verificación",
  );
}
