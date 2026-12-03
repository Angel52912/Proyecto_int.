// 03 · Verificación (CU-01): pantalla propia en `/acceso/codigo`, con el mismo diseño que el resto del acceso.
import { crear, ir } from "../../../ui/dom.js";
import { crearPantalla } from "../../../ui/layout.js";
import { datosAcceso } from "../flujo.js";
import { crearPasoCodigo } from "./codigo.js";

/**
 * Pantalla del código de 6 dígitos. Al enviar el código desde `/acceso/crear` o `/acceso/entrar`
 * se llega aquí, así el paso de verificación no rebota a `/acceso`.
 * @returns {Node}
 */
export function renderCodigo() {
  const { correo, modo } = datosAcceso();
  if (correo === "") {
    // Sin correo pendiente no hay nada que verificar: se vuelve al acceso.
    ir("/acceso");
    return crear("div");
  }

  const paso = crearPasoCodigo({
    correo,
    onCambiarCorreo: () => ir("/acceso"),
    mostrarPasos: modo === "crear",
  });

  return crearPantalla({ titulo: "Verificación", volver: "/acceso", clase: "acceso" }, [paso.nodo]);
}
