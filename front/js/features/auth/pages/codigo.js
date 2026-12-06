// 03 · Verificación (CU-01): código de 6 dígitos en su propia pantalla (`/acceso/codigo`), con reenvío (A2).
import { USAR_API_SIMULADA } from "../../../../../apis/config.js";
import { LONGITUD_CODIGO } from "../../../../../apis/lib/validate.js";
import { alSalir } from "../../../ui/ciclo.js";
import { crear } from "../../../ui/dom.js";
import { icono } from "../../../ui/iconos.js";
import { crearBoton } from "../../../ui/layout.js";
import { mensajeDeError } from "../../../ui/mensajes.js";
import { continuarTrasEntrar } from "../flujo.js";
import { api } from "../index.js";
import { crearPasosRegistro } from "./bienvenida.js";

/** Segundos de espera antes de poder pedir otro código. */
export const ESPERA_REENVIO = 60;

/**
 * "0:42" a partir de segundos.
 * @param {number} segundos
 * @returns {string}
 */
export function formatoCuenta(segundos) {
  const s = Math.max(0, Math.floor(segundos));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Reparte un texto pegado en las casillas: solo dígitos, como máximo los que caben desde `inicio`.
 * @param {string} texto
 * @param {number} [inicio]
 * @returns {string[]}
 */
export function repartirCodigo(texto, inicio = 0) {
  return texto.replace(/\D/g, "").slice(0, LONGITUD_CODIGO - inicio).split("");
}

/**
 * Arma el paso "Revisa tu correo" igual que las demás pantallas del acceso, para reutilizarlo en `/acceso/codigo`.
 * @param {{ correo: string, onCambiarCorreo: () => void, mostrarPasos?: boolean }} opciones
 * @returns {{ nodo: HTMLElement, enfocar: () => void }}
 */
export function crearPasoCodigo({ correo, onCambiarCorreo, mostrarPasos = true }) {
  // El error va justo debajo de las casillas: abajo, junto a Confirmar, lo tapaba el teclado del celular.
  const aviso = crear("p", { clase: "acceso__error-codigo", attrs: { role: "alert" } });

  const casillas = Array.from({ length: LONGITUD_CODIGO }, (_, indice) =>
    /** @type {HTMLInputElement} */ (
      crear("input", {
        attrs: {
          type: "text",
          inputmode: "numeric",
          autocomplete: indice === 0 ? "one-time-code" : "off",
          maxlength: indice === 0 ? LONGITUD_CODIGO : 1,
          "aria-label": `Dígito ${indice + 1} de ${LONGITUD_CODIGO}`,
        },
      })
    ),
  );
  const grupo = /** @type {HTMLFieldSetElement} */ (
    crear("fieldset", { clase: "codigo" }, [crear("legend", { clase: "oculto-visual", texto: "Código de verificación" }), ...casillas])
  );

  /** @param {string} texto */
  const mostrarAviso = (texto) => {
    aviso.replaceChildren(icono("cerrar", { tam: 16 }), crear("span", { texto }));
  };
  /** @param {string} texto */
  const mostrarError = (texto) => {
    mostrarAviso(texto);
    grupo.classList.remove("codigo--sacudir");
    // Se fuerza el reinicio de la animación para que se sacuda también en el segundo intento.
    void grupo.offsetWidth;
    grupo.classList.add("codigo--error", "codigo--sacudir");
  };
  const limpiarError = () => {
    aviso.replaceChildren();
    grupo.classList.remove("codigo--error");
  };

  /** @param {number} desde @param {string} texto */
  const rellenar = (desde, texto) => {
    const digitos = repartirCodigo(texto, desde);
    digitos.forEach((digito, i) => {
      casillas[desde + i].value = digito;
    });
    casillas[Math.min(desde + digitos.length, LONGITUD_CODIGO - 1)].focus();
  };

  casillas.forEach((casilla, indice) => {
    casilla.addEventListener("input", () => {
      limpiarError();
      const valor = casilla.value;
      casilla.value = "";
      if (valor.replace(/\D/g, "") === "") return;
      rellenar(indice, valor);
    });
    casilla.addEventListener("keydown", (evento) => {
      if (evento.key === "Backspace" && casilla.value === "" && indice > 0) {
        casillas[indice - 1].value = "";
        casillas[indice - 1].focus();
        evento.preventDefault();
      }
    });
    casilla.addEventListener("paste", (evento) => {
      evento.preventDefault();
      rellenar(indice, evento.clipboardData?.getData("text") ?? "");
    });
  });

  const confirmar = crearBoton("Confirmar", { tipo: "submit" });

  // A2: reenvío con cuenta regresiva.
  const reenvio = crear("p", { clase: "acceso__reenviar", attrs: { "aria-live": "polite" } });
  let restante = ESPERA_REENVIO;
  // El código ya se aceptó: si después falla cargar el perfil, se reintenta la carga sin volver a verificar
  // (un código de un solo uso no se puede canjear dos veces). Un reenvío sí reinicia la verificación.
  let verificado = false;
  /** @type {ReturnType<typeof setInterval> | null} */
  let reloj = null;
  const pintarReenvio = () => {
    if (restante > 0) {
      reenvio.replaceChildren(`¿No te llegó? Reenviar en ${formatoCuenta(restante)}`);
      return;
    }
    const boton = crear("button", {
      clase: "boton-texto",
      texto: "Reenviar código",
      attrs: { type: "button" },
      on: {
        click: async () => {
          /** @type {HTMLButtonElement} */ (boton).disabled = true;
          limpiarError();
          try {
            await api.resendEmailCode(correo);
            // La cuenta regresiva vuelve a empezar: es la señal de que el código nuevo salió.
            iniciarCuenta();
          } catch (error) {
            mostrarError(mensajeDeError(error));
            /** @type {HTMLButtonElement} */ (boton).disabled = false;
          }
        },
      },
    });
    reenvio.replaceChildren("¿No te llegó? ", boton);
  };
  const iniciarCuenta = () => {
    restante = ESPERA_REENVIO;
    // Código nuevo: hay que verificarlo de nuevo aunque el anterior se hubiera aceptado.
    verificado = false;
    if (reloj !== null) clearInterval(reloj);
    reloj = setInterval(() => {
      restante -= 1;
      pintarReenvio();
      if (restante <= 0 && reloj !== null) clearInterval(reloj);
    }, 1000);
    pintarReenvio();
  };
  iniciarCuenta();
  alSalir(() => {
    if (reloj !== null) clearInterval(reloj);
  });

  const formulario = crear(
    "form",
    {
      clase: "acceso__formulario",
      attrs: { novalidate: true },
      on: {
        submit: async (evento) => {
          evento.preventDefault();
          const codigo = casillas.map((casilla) => casilla.value).join("");
          if (codigo.length !== LONGITUD_CODIGO) {
            mostrarError(`Escribe los ${LONGITUD_CODIGO} dígitos del código.`);
            casillas.find((casilla) => casilla.value === "")?.focus();
            return;
          }
          confirmar.disabled = true;
          limpiarError();
          if (!verificado) {
            try {
              await api.verifyEmailCode(correo, codigo);
              verificado = true;
            } catch (error) {
              mostrarError(mensajeDeError(error, { invalid_code: "El código no es correcto o ya venció. Revísalo o pide uno nuevo." }));
              casillas.forEach((casilla) => {
                casilla.value = "";
              });
              casillas[0].focus();
              confirmar.disabled = false;
              return;
            }
          }
          try {
            await continuarTrasEntrar();
          } catch (error) {
            // El código ya se aceptó: el fallo es al cargar el perfil, no del código. No se borran las casillas.
            const noSesion = /** @type {{ code?: unknown } | null} */ (error)?.code === "not_authenticated";
            mostrarAviso(
              noSesion
                ? "Tu sesión no se abrió. Pide un código nuevo."
                : "Entraste, pero no pudimos cargar tu perfil. Revisa tu conexión e intenta de nuevo.",
            );
            confirmar.disabled = false;
          }
        },
      },
    },
    [
      mostrarPasos ? crearPasosRegistro(2) : null,
      crear("h2", { clase: "acceso__titulo", texto: "Revisa tu correo" }),
      crear("p", { clase: "acceso__texto" }, ["Enviamos un código de 6 dígitos a ", crear("span", { clase: "acceso__correo", texto: correo })]),
      USAR_API_SIMULADA ? crear("p", { clase: "acceso__simulado", texto: "Modo simulado: el código es 123456." }) : null,
      grupo,
      aviso,
      crear("div", { clase: "acceso__pie" }, [
        confirmar,
        crear("div", { clase: "acceso__enlaces-codigo" }, [
          reenvio,
          crear("button", {
            clase: "boton-texto acceso__cambiar",
            texto: "Cambiar correo",
            attrs: { type: "button" },
            on: { click: onCambiarCorreo },
          }),
        ]),
      ]),
    ],
  );

  return { nodo: formulario, enfocar: () => casillas[0].focus() };
}
