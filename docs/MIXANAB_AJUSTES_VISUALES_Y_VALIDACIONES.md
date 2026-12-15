# MiXanab: correcciones visuales, rediseño de Perfil y validación de pedidos

Este documento es para OpenCode. Léelo completo antes de tocar nada. Está dividido en **fases**; hazlas **en orden**. Cada fase tiene: qué buscar, qué hacer y cómo comprobar. Si algo de lo que dice este documento no coincide con lo que encuentras en el código, **detente y pregunta**; no inventes.

---

## 0. Reglas de trabajo

### 0.1 Alcance
- Solo **frontend**: HTML, CSS y JavaScript del cliente (carpeta `front/`).
- **No toques el backend**: nada de `apis/`, base de datos, políticas, endpoints, variables de entorno ni la lógica de autenticación. Si algo solo se puede arreglar en el backend, **no lo arregles**: anótalo en la sección "Pendientes para el equipo" del reporte final.
- No corrijas **contenido que escribieron usuarios** (nombres de talleres, mensajes de chat, fechas ya guardadas). Eso no es un error visual nuestro.

### 0.2 Lo que NO se toca ni se borra
Todo lo siguiente ya está hecho y funciona. No lo elimines, no lo reescribas y no cambies su comportamiento:
1. Los **dos modos de la interfaz** (celular y laptop) y su punto de corte. Se pueden **ajustar** CSS y márgenes dentro de cada modo, pero no se rediseña ni se elimina ninguno.
2. Lo ya aplicado de `MIXANAB_RESPONSIVE.md` (breakpoint único, mapa que llena su contenedor, `invalidateSize()` de Leaflet). Si ya está en el código, déjalo como está.
3. El **sistema de tema** (Automático / Claro / Oscuro) y su lógica de guardado.
4. La **introducción**, la pantalla de **acceso** y la tarjeta del pedido #6914 con sus fases animadas (solo se reubican trazos decorativos que chocan con texto, ver Fase 4).
5. Toda la lógica de negocio: envío de solicitudes, presupuestos, órdenes de trabajo, chats, sesión, rutas protegidas.
6. El **mapa** (inicialización de Leaflet, marcadores, geolocalización).

Regla general: **antes de borrar o reemplazar cualquier bloque, pregúntate si el cambio nuevo lo vuelve obsoleto.** Si no, no lo borres. Si lo borras, anótalo en el reporte con archivo y motivo.

### 0.3 Modo de trabajo
1. Crea una rama de git antes de empezar (por ejemplo `fix/visual-y-validaciones`). No hagas `push`.
2. Haz **un commit por fase** con mensaje claro (`fase 1: acento verde en barras de progreso`, etc.).
3. Cambios **pequeños y verificables**. No reescribas archivos completos; edita solo lo necesario.
4. Al terminar cada fase, escribe un resumen de 3 líneas: qué cambiaste, en qué archivos, qué falta. Si una comprobación falla, corrígela **antes** de pasar a la siguiente fase.
5. **No puedes ver el navegador.** No escribas "verificado visualmente". Todo lo que solo se compruebe en pantalla va a la lista "Para probar en el navegador" del reporte final (sección 11) y la probará el usuario.
6. Si el proyecto tiene **service worker** (hay un `manifest.webmanifest`, es una PWA), los cambios de CSS/JS pueden no verse por el caché. Si existe un nombre/versión de caché, súbela al terminar y avisa en el reporte.
7. Todo cambio visual debe verse bien en **tema claro, oscuro y automático**. Nunca escribas colores fijos (`#fff`, `#000`, hex sueltos) en el CSS nuevo: usa los tokens existentes.

### 0.4 Nombres de clases y tokens
Los nombres de clase, variables y archivos de este documento son **ilustrativos**. Primero busca cómo se llama cada cosa en el proyecto y **reutiliza los nombres reales**. No crees una segunda versión de algo que ya existe.

---

## 1. Inventario previo (no edites nada en esta fase)

Escribe el resultado en tu respuesta (o en `docs/inventario-ajustes.md`) y continúa. Si algo contradice este documento, detente y pregunta.

1. Lista la estructura de `front/` (carpetas y archivos). Identifica: archivos CSS globales, archivo del router (las rutas son tipo `#/chats`, `#/pedidos`, `#/mapa`, `#/principal`, `#/perfil`, `#/acceso`), y un archivo por vista.
2. Encuentra el **archivo de tokens/variables** de color (`:root { --... }`). Anota los nombres reales de: fondo, superficie/tarjeta, borde/línea, texto, texto atenuado, **acento (verde menta)**, texto sobre acento, error/peligro.
3. Encuentra el mecanismo del **tema** (¿atributo `data-theme`, clase en `<html>`, `prefers-color-scheme`?). Anota el selector exacto.
4. Encuentra la función existente de **cerrar sesión** (busca `signOut`, `logout`, `cerrarSesion`, `cerrar_sesion`). Anota archivo y nombre. **No la modifiques.**
5. Encuentra todos los `<input type="date">` y cualquier otro lugar donde se capture o se muestre una fecha del pedido (busca `type="date"`, `Date(`, `toLocale`, `Intl.DateTimeFormat`, `fecha`, `estimad`, `listo`). Anota archivo y línea.
6. Encuentra el **plazo fijo existente** (busca `plazo`, `PLAZO`, `vigencia`, `expira`, `dias`, `días`). Anota el valor y dónde se usa. **Se conserva.**
7. Encuentra los formularios del flujo de pedidos: solicitud del cliente, presupuesto del artesano, cambio de fase/seguimiento. Para cada uno anota: campos, cómo se envía (evento `submit` o `click`), y dónde se muestran errores.
8. Encuentra la decoración de **costura** (busca `costura`, `puntada`, `stitch`, `deco`, `<svg` con `stroke-dasharray`) en acceso e introducción.
9. Encuentra el CSS de cada vista: Principal, Buscar (mapa), Pedidos, Chats, Perfil, y el contenedor de página (¿existe un wrapper común o cada vista define su propio ancho?).

---

## 2. Errores detectados en las capturas (referencia)

Cada fase abajo corrige uno o varios de estos puntos. **[Front]** = es nuestro y se corrige. **[Datos]** = contenido de usuarios, no se toca.

| ID | Tipo | Qué se ve | Fase |
|----|------|-----------|------|
| E1 | Front | La barra de progreso (Pedidos, Inicio, Seguimiento) es **naranja**; el acento de la app, la introducción y el acceso es **verde**. | 1 |
| E2 | Front | En "¿Qué necesitas?" (Inicio) el ícono de Reparación está en recuadro café/naranja y el de Limpieza en recuadro azul. Fuera de la paleta verde. | 1 |
| E3 | Front | Márgenes y alineación distintos por vista: en **Pedidos** el título queda ~60 px a la izquierda de la tabla; en **Chats** el panel tiene ~145 px de margen izquierdo y ~25 px derecho (cargado a un lado); **Perfil** usa una columna centrada angosta distinta a las demás. | 2 |
| E4 | Front | Barras de scroll nativas claras y con flechas dentro de una interfaz oscura (lista de talleres del mapa, mensajes del chat, la página). | 3 |
| E5 | Front | En el chat, el resumen del pedido ("Reparación · #0121") muestra una **miniatura negra vacía** cuando no hay foto. | 3 |
| E6 | Front | En el mapa, el chip de filtro seleccionado ("Todos") es **blanco**; las demás selecciones de la app usan verde. | 3 |
| E7 | Front | En **Acceso**, una curva punteada **cruza el párrafo** "Encuentra talleres de calzado…" y una "x" queda **pegada al logo**. | 4 |
| E8 | Front | **Perfil**: demasiado alto; "Cerrar sesión" queda fuera de pantalla; el selector de tema queda al borde inferior. | 5 |
| E9 | Validación | Fechas sin límite: "Listo el 12 mar 2028" en un presupuesto aceptado; "Estimado 12 mar 2028" en el seguimiento. | 6 |
| E10 | Front (menor) | Todas las pestañas dicen solo "MiXanab"; el menú lateral no marca la vista activa para lectores de pantalla. | 7 |
| E11 | Datos | Fecha 2028 ya guardada; nombres como "Repadora de calzado etc….. Bolsas"; mensajes de prueba ("aiuda porfi", "un cafe"). | No tocar |

---

## 3. FASE 1: Acento verde en lo que quedó naranja (E1, E2)

### 3.1 Buscar
1. En todo `front/`, busca valores naranja/café/ámbar: `#FB8A4B`, `#B93A08`, `rgba(251, 138, 75`, `rgba(251,138,75`, `orange`, `amber`, `#E`+tonos naranja, y cualquier variable cuyo valor sea naranja (`--brand` antiguo, `--accent-old`, etc.).
2. Busca azules sueltos: `blue`, `#3B8BD4`, `#85B7EB`, y variables azules.
3. Haz una lista: archivo, línea, selector, y **para qué se usa** (barra de progreso, insignia de estado, ícono de categoría, marcador de mapa, otro).

### 3.2 Reglas de decisión
- **Barras de progreso** (segmento completado): usar el token de **acento** verde. Siempre.
- **Insignias de estado** ("Enviada", "En proceso", "Borrador", "Cerrado", "Abierto"): son color **semántico**. Se **conservan** pero deben salir de tokens propios (`--estado-enviada-bg/fg`, `--estado-proceso-bg/fg`, `--estado-borrador-bg/fg`, etc.) con valores para claro y oscuro. Si hoy son valores fijos, conviértelos a tokens sin cambiar su apariencia.
- **Íconos de categoría** (Reparación, Limpieza en "¿Qué necesitas?"): ambos con fondo tinte del acento (`color-mix(in srgb, var(--accent) 16%, transparent)`) e ícono en el color de acento. Así dejan de ser café y azul.
- **Marcadores del mapa** (pines con llave, pin del usuario): **no se cambian**. Necesitan contraste sobre el mapa claro. Anótalo en el reporte como excepción.

### 3.3 Hacer, paso a paso
1. Si no existen, define en el archivo de tokens (con valores para claro y oscuro): `--accent-soft` (tinte del acento al 16 %) y los tokens de estado de la lista anterior. Si ya existen equivalentes, reutilízalos.
2. En el CSS de la barra de progreso de **Pedidos** (fila "Fase 1 de 4 · Inspección"), cambia el color de relleno del segmento completado a `var(--accent)`. Deja intacto el color del segmento pendiente.
3. Haz lo mismo en la barra de la tarjeta "Tu pedido en curso" de **Inicio**.
4. Haz lo mismo en la vista de **Seguimiento** (banner, barra de 4 segmentos, círculo de la fase activa, check de fases completadas): todo en acento verde.
5. En "¿Qué necesitas?", cambia los dos recuadros de ícono a `background: var(--accent-soft)` y el color del ícono a `var(--accent)`.
6. Reemplaza los valores fijos de las insignias de estado por los tokens de estado.
7. Vuelve a buscar naranjas y azules (paso 3.1). Solo deben quedar: marcadores del mapa y tokens de estado definidos en el archivo de tokens.

### 3.4 Comprobar
- `grep` de naranjas/azules: lista final de excepciones en el reporte.
- Para probar en el navegador: Pedidos, Inicio, Seguimiento, en claro y oscuro.

---

## 4. Prerrequisito: responsive

Si al leer el código ves que `MIXANAB_RESPONSIVE.md` **no** se aplicó, avisa antes de continuar; no lo apliques tú dentro de esta tarea.

---

## 5. FASE 2: Alineación y márgenes entre vistas (E3)

### 5.1 Objetivo
Todas las vistas de la app (excepto el mapa, que va de borde a borde) comparten **el mismo contenedor**: mismo ancho máximo, mismo relleno lateral y **título alineado al borde izquierdo del contenido**.

### 5.2 Buscar
Para Inicio, Pedidos, Chats y Perfil: anota qué clase envuelve el contenido, y sus `max-width`, `margin`, `padding`, `width` en px. Anota cómo se alinea el título con respecto al primer bloque.

### 5.3 Hacer
1. Define variables en el archivo de tokens (nombres ilustrativos):
```css
:root {
  --page-max: 1200px;
  --page-pad: clamp(16px, 3vw, 40px);
  --page-gap: 24px;
}
```
2. Crea una sola clase de contenedor (o reutiliza la que ya exista):
```css
.page {
  width: 100%;
  max-width: var(--page-max);
  margin-inline: auto;
  padding: var(--page-pad);
  min-width: 0;
}
.page__title { margin: 0 0 var(--page-gap); }
```
3. **Pedidos:** envuelve título + pestañas + tabla en el mismo `.page`. El título y la tabla deben compartir el mismo borde izquierdo (hoy difieren ~60 px). Quita los márgenes o anchos propios que provocaban la diferencia, sin tocar el contenido de la tabla.
4. **Chats:** envuelve título + panel en `.page`. El panel (lista + conversación) ocupa el 100 % del ancho del contenedor. Elimina el margen izquierdo extra de ~145 px. La altura del panel: `calc(100dvh - <altura del título> - <padding vertical>)`, con `min-height: 480px` y `overflow: hidden` en el panel; el scroll ocurre **dentro** de la lista y de los mensajes, no en la página.
5. **Inicio:** si ya usa dos columnas centradas, solo reemplaza su contenedor por `.page` y conserva las columnas internas.
6. **Perfil:** se resuelve en la Fase 5 (usa `.page`).
7. **Mapa:** no usa `.page` (de borde a borde). No lo cambies.
8. Modo celular: `.page` con relleno `var(--page-pad)` (16 px). Deja espacio inferior para la barra de navegación de celular y el *safe area*: `padding-bottom: calc(var(--nav-bottom-h, 64px) + env(safe-area-inset-bottom) + var(--page-pad))` (usa la variable real de la altura de la barra inferior).

### 5.4 Comprobar
- Para probar en el navegador a 1280, 1440 y 1920 px: títulos alineados con su contenido; márgenes izquierdo y derecho simétricos en Chats y Pedidos.

---

## 6. FASE 3: Detalles visuales sueltos (E4, E5, E6)

### 6.1 Scrollbars (E4)
1. En el CSS global, define el esquema de color nativo según el tema (usa el selector de tema real que anotaste):
```css
:root[data-theme="dark"]  { color-scheme: dark; }
:root[data-theme="light"] { color-scheme: light; }
@media (prefers-color-scheme: dark)  { :root[data-theme="auto"] { color-scheme: dark; } }
@media (prefers-color-scheme: light) { :root[data-theme="auto"] { color-scheme: light; } }
```
2. Agrega scrollbars delgados y sin flechas (usa los tokens reales de texto):
```css
* {
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--text) 28%, transparent) transparent;
}
*::-webkit-scrollbar { width: 10px; height: 10px; }
*::-webkit-scrollbar-track { background: transparent; }
*::-webkit-scrollbar-button { display: none; }
*::-webkit-scrollbar-thumb {
  background: color-mix(in srgb, var(--text) 28%, transparent);
  border-radius: 999px;
  border: 3px solid transparent;
  background-clip: content-box;
}
```
3. No uses `overflow: scroll`; mantén `overflow: auto` donde ya exista.

### 6.2 Miniatura vacía (E5)
1. Busca dónde se pinta la miniatura del pedido en la cabecera del chat (resumen "Reparación · #0121"). Busca también otras imágenes opcionales (avatar de taller, foto de la lista, foto del pedido).
2. Si `src` está vacío/nulo **o** la imagen falla al cargar (`onerror`), muestra un **placeholder**: recuadro con `var(--accent-soft)` y el ícono de llave (el mismo que usan los marcadores de taller). **No cambies datos**; es solo la presentación.
3. Patrón sugerido:
```js
export function conFallback(img, crearPlaceholder) {
  const reemplazar = () => { img.replaceWith(crearPlaceholder()); };
  if (!img.getAttribute('src')) return reemplazar();
  img.addEventListener('error', reemplazar, { once: true });
}
```
4. El placeholder debe tener **el mismo tamaño** que la miniatura (para que no salte el diseño).

### 6.3 Chip seleccionado del mapa (E6)
1. En los chips de filtro del mapa ("Todos", "Reparación", "Limpieza", "Abierto ahora"), cambia el estado **seleccionado** a: fondo `var(--accent)`, texto `var(--on-accent)`, mismo tamaño y radio que hoy.
2. Estado no seleccionado: sin cambios.
3. Agrega `aria-pressed="true|false"` al chip si no lo tiene (sin cambiar la lógica de filtrado).

### 6.4 Comprobar
- Para probar en el navegador: scroll de la lista del mapa y del chat sin flechas; chat con pedido sin foto muestra placeholder; chip activo en verde.

---

## 7. FASE 4: Costura contra texto en Acceso e Introducción (E7)

### 7.1 El problema
En **Acceso**, una curva punteada cruza el párrafo "Encuentra talleres de calzado y talabartería cerca de ti y sigue tu pedido paso a paso", y una "x" queda pegada al logo "MiXanab". En la **Introducción**, el trazo punteado inferior termina muy cerca del enlace "¿Vienes a reparar algo?".

### 7.2 Regla
**Ningún trazo decorativo puede estar a menos de 16 px de un texto** (logo, titular, párrafos, enlaces, etiquetas). Pueden pasar por detrás de **tarjetas con fondo opaco** (el talón).

### 7.3 Hacer
1. Ubica el SVG/CSS de la decoración de cada pantalla (paso 1.8). Anota las curvas (`<path d=...>`) y los grupos de "x".
2. Prepara el archivo `docs/auditar-costura.js` con el siguiente código (no se carga en producción; el usuario lo pegará en la consola del navegador):
```js
(function auditarCostura(selector = '.deco', margen = 16) {
  const svg = document.querySelector(selector);
  if (!svg) return console.warn('No encontré', selector);
  const textos = [...document.querySelectorAll('h1,h2,h3,h4,p,label,a,.logo')]
    .filter(el => !svg.contains(el) && el.offsetParent !== null)
    .map(el => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ r }) => r.width > 0 && r.height > 0);
  const choques = [];
  svg.querySelectorAll('path, line, circle, polyline').forEach(forma => {
    if (typeof forma.getTotalLength !== 'function') return;
    const m = forma.getScreenCTM();
    if (!m) return;
    const largo = forma.getTotalLength();
    for (let d = 0; d <= largo; d += 6) {
      const p = forma.getPointAtLength(d);
      const x = m.a * p.x + m.c * p.y + m.e;
      const y = m.b * p.x + m.d * p.y + m.f;
      const golpe = textos.find(({ r }) =>
        x > r.left - margen && x < r.right + margen &&
        y > r.top - margen && y < r.bottom + margen);
      if (golpe) {
        choques.push({ texto: golpe.el.textContent.trim().slice(0, 40), x: Math.round(x), y: Math.round(y) });
        break;
      }
    }
  });
  console.table(choques);
  console.log(choques.length ? `${choques.length} choque(s) con texto` : 'Sin choques con texto');
  return choques;
})();
```
3. **Reubica** (no borres) la curva punteada que cruza el párrafo de Acceso: mueve sus puntos de control para que recorra la parte superior de la pantalla o el borde derecho, lejos del bloque de texto de la izquierda. Conserva el estilo (mismo `stroke-dasharray`, color y opacidad).
4. **Mueve el inicio de la hilera de "x"** que toca el logo: debe empezar al menos 24 px después del final del logo (desplaza el punto inicial a lo largo del trazo). Conserva espaciado parejo entre "x".
5. En la **Introducción**, acorta el trazo inferior o súbelo/bájalo para que su extremo quede a ≥ 16 px del enlace "¿Vienes a reparar algo?".
6. Modo celular: si hay menos espacio, **reduce la cantidad** de "x" y trazos en lugar de dejar que se amontonen sobre el texto. Deben conservar `aria-hidden="true"` y `pointer-events: none`.
7. Verifica que ningún trazo quede encima de un botón o campo de texto.

### 7.4 Comprobar
- El usuario pegará `docs/auditar-costura.js` en la consola de Acceso e Introducción a 1280, 1440 y 1920 px y en vista de celular. Resultado esperado: **"Sin choques con texto"**.

---

## 8. FASE 5: Rediseño de Perfil / Ajustes (E8)

### 8.1 Qué hay hoy (según las capturas)
Columna centrada de unos 840 px con: avatar grande (con la inicial), nombre, insignia de rol ("Cliente"), botón "Editar perfil"; después "MIS DATOS" (Edad, Dirección), la nota "Solo tú ves estos datos; los talleres no.", "MI ACTIVIDAD" (Mis pedidos, Avisos) y "Tema de color" (Automático / Claro / Oscuro). Todo usa mucho espacio vertical, así que **"Cerrar sesión" queda abajo y no se ve** sin desplazarse bastante.

### 8.2 Objetivo
Una pantalla **compacta y ordenada** donde, en laptop, **todo cabe sin scroll** (en una pantalla de 1080 px de alto) y **Cerrar sesión siempre es visible**; en celular, Cerrar sesión se ve **sin hacer scroll**.

**Se conserva todo lo que ya hay** (avatar, nombre, rol, editar perfil, datos, nota de privacidad, actividad, tema). Solo se reorganiza y se compacta. **Se agregan:** Cerrar sesión (con confirmación) y los enlaces legales, **solo si las rutas ya existen**.

### 8.3 Estructura (wireframes)

**Laptop (≥ breakpoint de laptop):** dos columnas. La izquierda es **fija al hacer scroll**.
```
Mi perfil
┌──────────────────────┐  ┌─────────────────────────────────────────────┐
│ (S)  SimplementeMai  │  │ CUENTA                                      │
│      [Cliente]       │  │ ▣ Edad                         21 años      │
│                      │  │ ▣ Dirección     Xoclán Canto, 97245 Mérida… │
│ [ ✎ Editar perfil ]  │  │ ⓘ Solo tú ves estos datos; los talleres no. │
│                      │  │                                             │
│ [ ⎋ Cerrar sesión ]  │  │ ACTIVIDAD                                   │
│                      │  │ ▣ Mis pedidos      4 en curso            >  │
└──────────────────────┘  │ ▣ Avisos                                 >  │
                          │                                             │
                          │ APARIENCIA                                  │
                          │ ▣ Tema de color [Automático|Claro|Oscuro]   │
                          │                                             │
                          │ AYUDA Y LEGAL                               │
                          │ ▣ Términos y condiciones                 >  │
                          │ ▣ Aviso de privacidad                    >  │
                          └─────────────────────────────────────────────┘
                              MiXanab · Mérida, Yuc.
```
**Celular (< breakpoint):** una columna.
```
Mi perfil                                  [⎋]  ← ícono Cerrar sesión, siempre visible
(S) SimplementeMai  [Cliente]
[ ✎ Editar perfil ]
CUENTA  …
ACTIVIDAD  …
APARIENCIA  …
AYUDA Y LEGAL  …
SESIÓN
[ ⎋ Cerrar sesión ]   ← fila al final (con espacio para la barra inferior)
```

### 8.4 Medidas (para que sea compacto)
- Avatar: **72 px** (hoy ~112 px). Nombre en 20 px / 600. Insignia de rol a su lado.
- Tarjeta de resumen: relleno 16 px.
- Filas de las listas: **alto mínimo 56 px**, relleno horizontal 16 px, línea divisoria de 1 px (`var(--line)`).
- Recuadro de ícono de fila: 36 × 36 px, radio 10 px, fondo `var(--accent-soft)`, ícono `var(--accent)`.
- Separación entre grupos: 20 px. Título de grupo: 12 px, mayúsculas, `letter-spacing: .08em`, color atenuado, margen inferior 8 px.
- Contenedor: usa `.page` de la Fase 2. En laptop: `grid-template-columns: 320px minmax(0, 640px); gap: 24px; align-items: start;`.

### 8.5 Estructura HTML (ilustrativa; reutiliza las clases reales)
```html
<main class="page perfil">
  <header class="perfil__top">
    <h1 class="page__title">Mi perfil</h1>
    <button class="icon-btn perfil__salir-mini" type="button"
            data-accion="cerrar-sesion" aria-label="Cerrar sesión"><!-- ícono salir --></button>
  </header>

  <div class="perfil__grid">
    <aside class="perfil__resumen">
      <div class="avatar" aria-hidden="true">S</div>
      <div class="perfil__id">
        <h2 class="perfil__nombre">SimplementeMai</h2>
        <span class="badge">Cliente</span>
      </div>
      <button class="btn btn--secundario" type="button" data-accion="editar-perfil">Editar perfil</button>
      <button class="btn btn--peligro perfil__salir" type="button" data-accion="cerrar-sesion">Cerrar sesión</button>
    </aside>

    <div class="perfil__ajustes">
      <section class="grupo" aria-labelledby="g-cuenta">
        <h3 class="grupo__titulo" id="g-cuenta">Cuenta</h3>
        <ul class="lista">
          <li class="fila"><span class="fila__icono">…</span><span class="fila__texto"><span class="fila__label">Edad</span></span><span class="fila__valor">21 años</span></li>
          <li class="fila"><span class="fila__icono">…</span><span class="fila__texto"><span class="fila__label">Dirección</span></span><span class="fila__valor">Xoclán Canto, 97245 Mérida, Yuc., México</span></li>
        </ul>
        <p class="nota">Solo tú ves estos datos; los talleres no.</p>
      </section>

      <section class="grupo" aria-labelledby="g-actividad">…</section>
      <section class="grupo" aria-labelledby="g-apariencia">…</section>
      <section class="grupo" aria-labelledby="g-legal">…</section>
      <section class="grupo grupo--sesion" aria-labelledby="g-sesion">
        <h3 class="grupo__titulo" id="g-sesion">Sesión</h3>
        <ul class="lista"><li class="fila fila--peligro"><button type="button" data-accion="cerrar-sesion">Cerrar sesión</button></li></ul>
      </section>
    </div>
  </div>

  <footer class="perfil__pie">MiXanab · Mérida, Yuc.</footer>
  <!-- <dialog> de confirmación, ver 8.7 -->
</main>
```
Reglas del HTML:
- Las filas que **navegan** (Mis pedidos, Avisos, Términos, Aviso de privacidad) son `<a href="#/...">` con la ruta **ya existente**. Las filas de solo lectura (Edad, Dirección) son `<li>` sin enlace ni chevron.
- "Mis pedidos" puede mostrar "N en curso" **solo si ese dato ya está cargado** en la app. **No agregues llamadas nuevas al backend.** Si no está disponible, omite el texto.
- Si las rutas de Términos o Aviso de privacidad **no existen** todavía, **no crees el grupo "Ayuda y legal"** y anótalo en el reporte.

### 8.6 CSS clave (usa los tokens reales)
```css
.perfil__grid { display: grid; gap: 20px; }
.perfil__resumen {
  display: grid; grid-template-columns: auto 1fr; gap: 12px 16px; align-items: center;
  padding: 16px; border: 1px solid var(--line); border-radius: 16px; background: var(--surface);
}
.perfil__resumen .avatar { width: 72px; height: 72px; font-size: 28px; }
.perfil__resumen .btn { grid-column: 1 / -1; }
.perfil__salir { display: none; }          /* solo laptop */
.perfil__salir-mini { display: inline-flex; } /* solo celular */
.grupo + .grupo { margin-top: 20px; }
.grupo__titulo { font-size: 12px; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); margin: 0 0 8px; }
.lista { list-style: none; margin: 0; padding: 0; border: 1px solid var(--line); border-radius: 16px; background: var(--surface); overflow: hidden; }
.fila { display: flex; align-items: center; gap: 12px; min-height: 56px; padding: 8px 16px; }
.fila + .fila { border-top: 1px solid var(--line); }
.fila__icono { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; background: var(--accent-soft); color: var(--accent); flex: none; }
.fila__texto { flex: 1; min-width: 0; }
.fila__valor { color: var(--muted); text-align: right; overflow-wrap: anywhere; }
.nota { font-size: 13px; color: var(--muted); margin: 8px 4px 0; }
.perfil__pie { text-align: center; font-size: 13px; color: var(--muted); margin-top: 24px; }

@media (min-width: 900px) { /* usa el breakpoint REAL de laptop */
  .perfil__grid { grid-template-columns: 320px minmax(0, 640px); gap: 24px; align-items: start; }
  .perfil__resumen { position: sticky; top: 24px; grid-template-columns: auto 1fr; }
  .perfil__salir { display: inline-flex; }
  .perfil__salir-mini, .grupo--sesion { display: none; }
}
```
- En celular, el contenido debe dejar espacio inferior suficiente para la barra de navegación (usa el mismo `padding-bottom` de la Fase 2).
- `.btn--peligro`: borde y texto con el token de error existente (`var(--danger)` o el real); fondo transparente; al pasar el cursor, tinte suave del mismo color. **No** uses rojo fijo.

### 8.7 Cerrar sesión con confirmación
1. Agrega un `<dialog>` al final de la vista:
```html
<dialog id="dlg-salir" class="dialogo" aria-labelledby="dlg-salir-titulo" aria-describedby="dlg-salir-texto">
  <h2 id="dlg-salir-titulo">¿Cerrar sesión?</h2>
  <p id="dlg-salir-texto">Para volver a entrar necesitarás tu correo o tu cuenta de Google.</p>
  <div class="dialogo__acciones">
    <button type="button" class="btn btn--secundario" data-dlg="cancelar" autofocus>Cancelar</button>
    <button type="button" class="btn btn--peligro" data-dlg="confirmar">Cerrar sesión</button>
  </div>
</dialog>
```
2. Un solo manejador delegado para **todos** los `[data-accion="cerrar-sesion"]`:
```js
const dlg = document.getElementById('dlg-salir');
let origen = null;
document.addEventListener('click', (e) => {
  const abrir = e.target.closest('[data-accion="cerrar-sesion"]');
  if (abrir) { origen = abrir; dlg.showModal(); return; }
  const op = e.target.closest('[data-dlg]');
  if (!op) return;
  if (op.dataset.dlg === 'cancelar') { dlg.close(); origen?.focus(); }
  if (op.dataset.dlg === 'confirmar') { dlg.close(); /* LLAMA AQUÍ a la función de cierre de sesión EXISTENTE, sin modificarla */ }
});
dlg.addEventListener('cancel', () => origen?.focus()); // tecla Esc
```
3. El fondo del diálogo (`::backdrop`) oscurecido con transparencia; el diálogo con `background: var(--surface)`, `border: 1px solid var(--line)`, radio 16 px, relleno 20 px, ancho `min(92vw, 400px)`. En celular los botones pueden ir en columna (confirmar arriba).
4. **No** cambies el comportamiento del cierre de sesión (redirecciones, limpieza de sesión): solo se llama a lo que ya existe.
5. Como el listener es de `document`, asegúrate de registrarlo **una sola vez** y quitarlo al salir de la vista si el router vuelve a montar la vista (evita duplicados).

### 8.8 Selector de tema
- Conserva toda la lógica existente de guardado y aplicación del tema.
- Solo cambia la presentación: control segmentado de 3 opciones con `role="radiogroup"` y cada opción `role="radio"` + `aria-checked`. Opción seleccionada: borde `var(--accent)` y fondo `var(--accent-soft)`, texto en peso 600.
- Debe quedar **dentro del grupo "Apariencia"**, dentro de una fila, y no pegado al borde de la pantalla.

### 8.9 Perfil de artesano
No se ha visto en las capturas. Si el rol es artesano y la vista muestra más bloques (datos del taller, horario, servicios, fotos, etc.):
1. **Conserva todos esos bloques con su lógica.**
2. Colócalos en un grupo **"Mi taller"** entre "Cuenta" y "Actividad", usando el mismo componente de lista (`.grupo` + `.fila`).
3. Si un bloque es un formulario o una galería que no encaja como fila, déjalo como tarjeta dentro del grupo, con el mismo radio y borde.
4. Anota en el reporte qué bloques viste.

### 8.10 Accesibilidad
- Orden de foco lógico: título → resumen → grupos → Cerrar sesión.
- Todos los botones con `type="button"`; área táctil ≥ 44 px en celular.
- Íconos decorativos con `aria-hidden="true"`; el ícono de Cerrar sesión (solo ícono) con `aria-label`.
- Contraste del texto atenuado ≥ 4.5:1 en claro y oscuro.

### 8.11 Criterios de aceptación
- [ ] En laptop (1080 px de alto) Perfil cabe sin scroll y "Cerrar sesión" se ve siempre (botón de la tarjeta izquierda, fija).
- [ ] En celular, el ícono de Cerrar sesión se ve arriba sin desplazarse y la fila final queda visible sobre la barra inferior.
- [ ] Cerrar sesión pide confirmación; "Cancelar" y Esc no cierran sesión; "Cerrar sesión" usa la función existente.
- [ ] Se conservan: avatar, nombre, rol, Editar perfil, Edad, Dirección, nota de privacidad, Mis pedidos, Avisos y selector de tema funcionando igual.
- [ ] Sin colores fijos; se ve bien en claro, oscuro y automático.
- [ ] Sin llamadas nuevas al backend.

---

## 9. FASE 6: Validaciones en pedidos (E9)

### 9.1 Objetivo
Evitar datos absurdos al **crear** o **cotizar** un pedido: sobre todo **fechas incoherentes** (años después), y de paso montos, textos y fotos. **El plazo fijo que ya existe se conserva**; estas reglas se suman.

> Importante: estas validaciones viven en el navegador y **se pueden saltar**. La validación definitiva debe ir también en el backend; eso **no se hace aquí** y se reporta en la sección "Pendientes para el equipo".

### 9.2 Reglas (tabla de referencia)

| Campo | Regla | Mensaje |
|-------|-------|---------|
| Fecha en que estará listo / entrega estimada | Obligatoria. No anterior a **hoy** (zona `America/Merida`). No posterior a **hoy + 60 días**. Fecha real (no "31 feb"). Año de 4 dígitos. | "Elige una fecha." / "La fecha no puede ser anterior a hoy." / "La fecha no puede pasar del {fecha} (máximo 60 días desde hoy). Elige una más cercana." / "Escribe una fecha válida." |
| Fecha de cada fase (si existe en seguimiento) | Cada fecha ≥ la de la fase anterior y ≤ la fecha final. | "Esta fecha no puede ser anterior a la de la fase previa ({fecha})." |
| Monto del presupuesto | Obligatorio. Solo dígitos, máx. 2 decimales. Mínimo **1.00**, máximo **99,999.99**. | "Escribe el monto." / "Usa solo números, con máximo 2 decimales." / "El monto mínimo es $1.00." / "El monto máximo es $99,999.99." |
| Descripción del daño (solicitud) | Se recortan espacios. Mínimo **10**, máximo **500** caracteres. Debe tener letras o números. | "Cuéntanos un poco más (mínimo 10 caracteres)." / "Máximo 500 caracteres." |
| Nota del presupuesto | Opcional. Máximo **280** caracteres. | "Máximo 280 caracteres." |
| Fotos | Máximo **5**. Tipos JPG, PNG o WebP. Máx. **5 MB** cada una. | "Puedes subir hasta 5 fotos." / "{archivo} no es una imagen válida. Usa JPG, PNG o WebP." / "{archivo} pesa más de 5 MB." |

Estos números viven **todos en un solo lugar** (9.3). Si ya existen límites más estrictos en el código, **respétalos** (usa el más estricto).

### 9.3 Módulo central `reglas-pedidos`
Crea **un solo archivo** (por ejemplo `front/js/reglas-pedidos.js`; usa la carpeta real de utilidades). Si el proyecto no usa módulos ES (`<script type="module">`), expón las funciones en un objeto global `window.ReglasPedidos` en lugar de `export`.

```js
export const REGLAS = Object.freeze({
  ZONA: 'America/Merida',
  FECHA_MIN_DIAS: 0,
  FECHA_MAX_DIAS: 60,
  MONTO_MIN: 1,
  MONTO_MAX: 99999.99,
  DESC_MIN: 10,
  DESC_MAX: 500,
  NOTA_MAX: 280,
  FOTOS_MAX: 5,
  FOTO_MAX_MB: 5,
  FOTO_TIPOS: ['image/jpeg', 'image/png', 'image/webp'],
});

const pad = (n) => String(n).padStart(2, '0');
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** Fecha de hoy en Mérida, formato YYYY-MM-DD (no usa UTC). */
export function hoyISO(zona = REGLAS.ZONA) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: zona }).format(new Date());
}

/** Convierte 'YYYY-MM-DD' en partes; devuelve null si no es una fecha real. */
export function parseISO(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return { y, mo, d };
}

export function sumarDiasISO(iso, dias) {
  const p = parseISO(iso);
  if (!p) return null;
  const dt = new Date(Date.UTC(p.y, p.mo - 1, p.d + dias));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

/** Formato corto: '12 dic' o '12 dic 2027' si el año no es el actual. */
export function formatearFecha(iso) {
  const p = parseISO(iso);
  if (!p) return '';
  const anioActual = Number(hoyISO().slice(0, 4));
  return `${p.d} ${MESES[p.mo - 1]}${p.y !== anioActual ? ' ' + p.y : ''}`;
}

export function limitesFecha({ minDias, maxDias } = {}) {
  const hoy = hoyISO();
  return {
    hoy,
    min: sumarDiasISO(hoy, minDias ?? REGLAS.FECHA_MIN_DIAS),
    max: sumarDiasISO(hoy, maxDias ?? REGLAS.FECHA_MAX_DIAS),
  };
}

/** desde: fecha mínima extra (por ejemplo la de la fase anterior). */
export function validarFecha(valor, { minDias, maxDias, requerida = true, desde } = {}) {
  const { min, max } = limitesFecha({ minDias, maxDias });
  const minimo = desde && desde > min ? desde : min;
  if (!valor) {
    return requerida ? { ok: false, codigo: 'vacia', mensaje: 'Elige una fecha.' } : { ok: true };
  }
  if (!parseISO(valor)) return { ok: false, codigo: 'invalida', mensaje: 'Escribe una fecha válida.' };
  if (valor < minimo) {
    return {
      ok: false, codigo: 'pasada',
      mensaje: desde && desde > min
        ? `Esta fecha no puede ser anterior a la de la fase previa (${formatearFecha(desde)}).`
        : 'La fecha no puede ser anterior a hoy.',
    };
  }
  if (valor > max) {
    return {
      ok: false, codigo: 'lejana',
      mensaje: `La fecha no puede pasar del ${formatearFecha(max)} (máximo ${maxDias ?? REGLAS.FECHA_MAX_DIAS} días desde hoy). Elige una más cercana.`,
    };
  }
  return { ok: true };
}

const dinero = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);

export function validarMonto(valor) {
  const txt = String(valor ?? '').trim().replace(/,/g, '');
  if (txt === '') return { ok: false, mensaje: 'Escribe el monto.' };
  if (!/^\d+(\.\d{1,2})?$/.test(txt)) return { ok: false, mensaje: 'Usa solo números, con máximo 2 decimales.' };
  const n = Number(txt);
  if (n < REGLAS.MONTO_MIN) return { ok: false, mensaje: `El monto mínimo es ${dinero(REGLAS.MONTO_MIN)}.` };
  if (n > REGLAS.MONTO_MAX) return { ok: false, mensaje: `El monto máximo es ${dinero(REGLAS.MONTO_MAX)}.` };
  return { ok: true, valor: n };
}

export function validarTexto(valor, { min = 0, max, nombre = 'Este campo', requerido = false } = {}) {
  const t = String(valor ?? '').replace(/\s+/g, ' ').trim();
  if (!t) return requerido ? { ok: false, mensaje: `${nombre} es obligatorio.` } : { ok: true, valor: '' };
  if (t.length < min) return { ok: false, mensaje: `Cuéntanos un poco más (mínimo ${min} caracteres).` };
  if (max && t.length > max) return { ok: false, mensaje: `Máximo ${max} caracteres.` };
  if (!/[\p{L}\p{N}]/u.test(t)) return { ok: false, mensaje: 'Escribe letras o números.' };
  return { ok: true, valor: t };
}

export function validarFotos(lista, yaAgregadas = 0) {
  const archivos = Array.from(lista || []);
  if (yaAgregadas + archivos.length > REGLAS.FOTOS_MAX) {
    return { ok: false, mensaje: `Puedes subir hasta ${REGLAS.FOTOS_MAX} fotos.` };
  }
  for (const f of archivos) {
    if (!REGLAS.FOTO_TIPOS.includes(f.type)) {
      return { ok: false, mensaje: `"${f.name}" no es una imagen válida. Usa JPG, PNG o WebP.` };
    }
    if (f.size > REGLAS.FOTO_MAX_MB * 1024 * 1024) {
      return { ok: false, mensaje: `"${f.name}" pesa más de ${REGLAS.FOTO_MAX_MB} MB.` };
    }
  }
  return { ok: true, archivos };
}

/** Conecta un <input type="date"> con límites, ayuda y mensajes. Devuelve la función "revisar". */
export function conectarFecha(input, { ayudaEl, mensajeEl, ...opts } = {}) {
  const aplicarLimites = () => {
    const { min, max } = limitesFecha(opts);
    input.min = min;
    input.max = max;
    if (ayudaEl) ayudaEl.textContent = `Puedes elegir desde el ${formatearFecha(min)} hasta el ${formatearFecha(max)}.`;
  };
  const revisar = () => {
    aplicarLimites(); // por si la página estuvo abierta pasada la medianoche
    const r = validarFecha(input.value, { ...opts, requerida: input.required });
    input.setAttribute('aria-invalid', String(!r.ok));
    if (mensajeEl) mensajeEl.textContent = r.ok ? '' : r.mensaje;
    return r;
  };
  aplicarLimites();
  input.addEventListener('focus', aplicarLimites);
  input.addEventListener('change', revisar);
  input.addEventListener('blur', revisar);
  input.addEventListener('input', () => { if (input.getAttribute('aria-invalid') === 'true') revisar(); });
  return revisar;
}

/** Evita envíos dobles: deshabilita el botón mientras la tarea está en curso. */
export async function conBloqueo(boton, tarea) {
  if (boton.disabled) return;
  const textoOriginal = boton.textContent;
  boton.disabled = true;
  boton.setAttribute('aria-busy', 'true');
  boton.textContent = 'Enviando…';
  try { return await tarea(); }
  finally {
    boton.disabled = false;
    boton.removeAttribute('aria-busy');
    boton.textContent = textoOriginal;
  }
}

/** Prueba rápida: pégala en consola o llámala en desarrollo. Si no sale "FALLÓ", todo bien. */
export function autoPruebaReglas() {
  const c = (cond, msg) => console.assert(cond, 'FALLÓ: ' + msg);
  const { hoy } = limitesFecha();
  c(validarFecha(hoy).ok, 'hoy debe ser válido');
  c(!validarFecha(sumarDiasISO(hoy, -1)).ok, 'ayer no');
  c(validarFecha(sumarDiasISO(hoy, REGLAS.FECHA_MAX_DIAS)).ok, 'el último día permitido sí');
  c(!validarFecha(sumarDiasISO(hoy, REGLAS.FECHA_MAX_DIAS + 1)).ok, 'un día después del máximo no');
  c(!validarFecha('2046-01-01').ok, '2046 no');
  c(!validarFecha('2028-03-12').ok, '12 mar 2028 no');
  c(!validarFecha('').ok, 'vacía no');
  c(!validarFecha('2026-02-31').ok, 'fecha imposible no');
  c(validarMonto('80').ok && validarMonto('80.50').ok && validarMonto('99999.99').ok, 'montos válidos');
  c(!validarMonto('0').ok && !validarMonto('-5').ok && !validarMonto('12.345').ok
    && !validarMonto('abc').ok && !validarMonto('100000').ok, 'montos inválidos');
  c(!validarTexto('hola', { min: 10, max: 500, requerido: true }).ok, 'texto corto no');
  console.log('autoPruebaReglas terminó');
}
```
Puntos clave del código (no los cambies sin motivo):
- Las fechas se manejan como **texto `YYYY-MM-DD`** y se comparan como texto. **No uses `new Date('2026-12-12')`** para estas fechas: se interpreta como UTC y en México puede mostrar el día anterior.
- "Hoy" se calcula en `America/Merida`, no en UTC.
- Los límites se recalculan al enfocar y al validar, por si la página queda abierta pasada la medianoche.

### 9.4 Aplicar a cada formulario (paso a paso)
Haz esto **uno por uno**, empezando por el **presupuesto del artesano** (donde se vio "Listo el 12 mar 2028"):

**A. Presupuesto del artesano (monto, fecha "Listo el", nota)**
1. En el HTML del campo de fecha, deja o agrega `type="date"` y `required`, y agrega dos párrafos para ayuda y error:
```html
<label for="pres-fecha">Fecha en que estará listo</label>
<input id="pres-fecha" name="fecha" type="date" required
       aria-describedby="pres-fecha-ayuda pres-fecha-error">
<p id="pres-fecha-ayuda" class="campo__ayuda"></p>
<p id="pres-fecha-error" class="campo__error" role="status" aria-live="polite"></p>
```
2. El monto: `type="text"` con `inputmode="decimal"` y `autocomplete="off"` (no uses `type="number"`: permite `e`, `-` y comportamientos raros). Agrega sus párrafos `campo__error`.
3. En el JS del formulario conecta:
```js
const revisarFecha = conectarFecha(inputFecha, { ayudaEl, mensajeEl });
```
4. En el envío (evento `submit`, o el `click` del botón si así funciona hoy), **antes** de la lógica existente:
```js
const rFecha = revisarFecha();
const rMonto = validarMonto(inputMonto.value);
const rNota  = validarTexto(inputNota.value, { max: REGLAS.NOTA_MAX, nombre: 'La nota' });
mostrarError(errMonto, rMonto);   // helper local: escribe r.mensaje o vacía
mostrarError(errNota, rNota);
if (!rFecha.ok || !rMonto.ok || !rNota.ok) {
  e.preventDefault();
  // foco al primer campo inválido (en el orden de la pantalla)
  [[!rFecha.ok, inputFecha], [!rMonto.ok, inputMonto], [!rNota.ok, inputNota]].find(([malo]) => malo)?.[1].focus();
  return;
}
// seguir con el envío EXISTENTE sin cambios, usando rMonto.valor y rNota.valor ya limpios
```
5. Envuelve el envío existente con `conBloqueo(botonEnviar, async () => { /* envío existente */ })` para evitar dobles clics.
6. Si el servidor responde con error, muestra el mensaje en un `<p role="status" aria-live="polite">` del propio formulario (no con `alert`). **No inventes códigos de error**: muestra lo que devuelva la app o un mensaje genérico ("No se pudo enviar. Intenta de nuevo.").

**B. Solicitud del cliente (descripción, fotos, servicio, taller)**
1. Descripción: `validarTexto(valor, { min: REGLAS.DESC_MIN, max: REGLAS.DESC_MAX, requerido: true, nombre: 'La descripción' })`. Agrega contador "N/500" que se actualiza con `input` (texto atenuado, 13 px). Usa `maxlength="500"` también.
2. Fotos: al elegir archivos, `validarFotos(files, yaAgregadas)`; si falla, muestra el mensaje y **no agregues** los archivos. Muestra "N de 5 fotos".
3. Si hay una fecha deseada en la solicitud, aplica `conectarFecha` con las mismas reglas.
4. Envía con `conBloqueo`.
5. **Opcional** (la app es para celulares básicos y poco internet): antes de subir, reduce la foto a máximo 1600 px de lado y calidad JPEG 0.8 con `<canvas>`. Si lo haces, mantén el nombre original, conserva la validación de tipo y tamaño **antes** de reducir, y no rompas el flujo de subida existente. Si no estás seguro, **omítelo** y anótalo como sugerencia.

**C. Seguimiento / cambio de fase (si el artesano captura fecha o nota por fase)**
1. Aplica `conectarFecha` con `desde` = fecha de la fase previa (si existe) y verifica que ninguna fecha de fase supere la fecha final del pedido.
2. Si en el seguimiento **no** se captura ninguna fecha (solo se muestra la estimada), no agregues campos nuevos.

**D. Fechas mostradas**
1. Si ya existe una función de formato de fechas, **úsala y no la reemplaces**. Verifica solo que reciba `YYYY-MM-DD` sin `new Date('YYYY-MM-DD')` directo (error de un día en UTC). Si lo tiene, corrígelo usando `parseISO`/`formatearFecha`.
2. **No modifiques ni escondas fechas ya guardadas** (por ejemplo la de 2028). Eso se reporta como dato a corregir (sección 10).

### 9.5 Estilo de los mensajes
- `.campo__error`: texto 13 px, color del token de error, **altura mínima 18 px** para que el formulario no salte al aparecer.
- `[aria-invalid="true"]`: borde del token de error.
- `.campo__ayuda`: 13 px, color atenuado.
- Todo con tokens; nada de rojo fijo.

### 9.6 Casos para probar (en el navegador, por el usuario)

| Caso | Resultado esperado |
|------|--------------------|
| Fecha = hoy | Válida |
| Fecha = ayer | Error "anterior a hoy" |
| Fecha = hoy + 60 días | Válida |
| Fecha = hoy + 61 días | Error de fecha lejana |
| Año 2028 o 2046 (escrito a mano) | Error de fecha lejana |
| Año de 5 dígitos (ej. 20000) | Error "fecha válida" o lejana; nunca se envía |
| Campo vacío (obligatorio) | Error "Elige una fecha." |
| Dejar la página abierta pasada la medianoche y enviar | Se revalidan los límites con el día nuevo |
| Monto 0, -5, 12.345, "abc", 100000 | Error |
| Monto 80, 80.5, 99999.99 | Válido |
| Descripción de 5 caracteres | Error de mínimo |
| Descripción de 501 caracteres | No se puede escribir más de 500 |
| 6 fotos / PDF / archivo de 6 MB | Error y no se agregan |
| Doble clic rápido en Enviar | Se envía **una vez** |
| Respuesta con error del servidor | Mensaje visible en el formulario, botón vuelve a habilitarse |

### 9.7 Criterios de aceptación
- [ ] Un solo archivo con todas las reglas; ningún número "mágico" repetido en otros archivos.
- [ ] No es posible enviar un presupuesto con fecha pasada ni a más de 60 días (ni escribiéndola a mano).
- [ ] El plazo fijo existente sigue funcionando igual.
- [ ] No hay envíos dobles.
- [ ] Mensajes en español, claros, sin saltos de diseño.
- [ ] Sin cambios en el backend.

---

## 10. FASE 7: detalles menores y accesibilidad (E10)

1. **Título de pestaña por vista:** en el router, al cambiar de ruta actualiza `document.title`: `Inicio · MiXanab`, `Buscar · MiXanab`, `Pedidos · MiXanab`, `Chats · MiXanab`, `Mi perfil · MiXanab`. Sin tocar la lógica del router.
2. **Menú lateral:** el elemento activo lleva `aria-current="page"`. El menú es un `<nav aria-label="Principal">`.
3. **Foco visible:** todo elemento interactivo debe mostrar un contorno claro con `:focus-visible` (usa `outline: 2px solid var(--accent); outline-offset: 2px`). Revisa que ningún `outline: none` lo elimine sin reemplazo.
4. **Imágenes:** las fotos de talleres con `alt` descriptivo (nombre del taller) y `loading="lazy"` en listas; las decorativas con `alt=""`.
5. **Botones:** todos los `<button>` fuera de un `<form>` con `type="button"`.
6. `<html lang="es">` y `<meta name="theme-color">` acorde al fondo (uno para claro y otro para oscuro con `media`).
7. Respeta `prefers-reduced-motion` en cualquier animación **nueva** que agregues (el diálogo, transiciones del selector).

---

## 11. Verificación final

### 11.1 Lo que haces tú (sin navegador)
- `grep` de colores (Fase 1) y de valores fijos nuevos: no debe haber `#fff`, `#000` ni hex sueltos en el CSS agregado.
- Revisa que no quedaron `console.log` de depuración ni código comentado que hayas dejado.
- Revisa que todos los archivos que modificaste estén en el reporte y que ningún archivo de `apis/` aparezca en `git diff --stat`.
- Si hay service worker, sube la versión del caché y anótalo.

### 11.2 Para probar en el navegador (lo hace el usuario)
Probar en **tema claro, oscuro y automático**, y en anchos **360, 390, 768, 1024, 1280, 1440 y 1920 px** (además de arrastrar el ancho de forma continua):
- [ ] Barras de progreso verdes en Pedidos, Inicio y Seguimiento.
- [ ] "¿Qué necesitas?" sin café ni azul.
- [ ] Títulos alineados con su contenido; márgenes simétricos en Chats y Pedidos.
- [ ] Scrollbars delgados, sin flechas.
- [ ] Chat con pedido sin foto muestra placeholder.
- [ ] Chip activo del mapa en verde.
- [ ] `auditar-costura.js` en Acceso e Introducción: "Sin choques con texto".
- [ ] Perfil: cabe sin scroll en laptop; Cerrar sesión visible y con confirmación; en celular, ícono arriba y fila al final visibles.
- [ ] Todos los casos de la tabla 9.6.
- [ ] Pestañas con título por vista.
- [ ] Nada de lo que ya funcionaba se rompió: login, registro, mapa, chat, pedidos, seguimiento, tema, tarjeta animada de fases.

---

## 12. Pendientes para el equipo (NO se hacen aquí; solo se reportan)

1. **Validación en el servidor:** repetir las reglas de fecha, monto, texto y fotos en el backend (por ejemplo restricciones o validaciones en la base de datos), porque la validación del navegador se puede saltar. Por el dominio que aparece en DevTools parece usarse un servicio tipo Supabase; si es así, revisar restricciones `CHECK` y políticas.
2. **Datos ya guardados con fechas absurdas** (por ejemplo "12 mar 2028"): corregirlos a mano en la base de datos o pedir al artesano que edite el presupuesto. No se esconden en pantalla.
3. **Contenido de prueba** en la base (nombres de talleres con "....." y mensajes de prueba): limpiar antes de la demo.
4. **Decisión de redacción:** la introducción mezcla trato de "usted/su" ("pone su taller", "solo necesita su celular") con botones en primera persona ("Registrar mi taller") y otras secciones en "tú". Que el equipo decida un solo trato. **No lo cambies sin confirmación.**
5. Cualquier cosa que durante el trabajo requiera tocar el backend.

---

## 13. Entrega

Al terminar, responde con:
1. **Resumen por fase** (qué se hizo, archivos tocados).
2. **Excepciones** de color que quedaron (marcadores del mapa, tokens de estado).
3. **Tokens y clases nuevas** que creaste y dónde viven.
4. **Qué bloques del perfil de artesano** encontraste (si los hay) y dónde quedaron.
5. **Qué decidiste** donde este documento dejó margen.
6. **Lista "Para probar en el navegador"** (sección 11.2) con lo que no pudiste verificar.
7. **Pendientes para el equipo** (sección 12).
8. Lo que **eliminaste**, si eliminaste algo, con archivo y motivo.
