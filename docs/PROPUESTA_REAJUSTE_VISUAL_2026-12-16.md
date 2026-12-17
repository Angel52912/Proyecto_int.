# Propuesta de reajuste visual — MiXanab (2026-12-16)

**Estado:** propuesta. **No se modificó código.** Este documento es el entregable; la implementación queda para otra rama.

## 0. Resumen ejecutivo

La app no está “sin terminar”: está peleando contra **cinco sistemas visuales distintos a la vez**. Hay una paleta verde bosque en `tokens.css`, una documentación que todavía describe naranja y azul marino, una landing con sus propios alias de color, botones con sombras de tres intensidades diferentes y un corte de escritorio que se anuncia en 720 px pero se pinta en 1024 px durante el primer frame.

El reajuste profesional no es “hacerlo más bonito”. Es **eliminar excepciones**, dejar una sola fuente de verdad y convertir la calidez en jerarquía en lugar de ruido. La meta: que alguien abra Inicio, Buscar, Pedidos o Mi perfil y sienta que son el mismo producto, sin tener que releer cada pantalla desde cero.

---

## 1. Diagnóstico sin anestesia

| # | Error real | Evidencia en el código | Consecuencia |
|---:|---|---|---|
| 1 | **El corte de escritorio miente.** El script previo al pintado usa 1024 px; el módulo definitivo usa 720 px. | `front/js/antes-de-pintar.js:3,12` dice `(min-width: 1024px)` y hasta comenta que es “el mismo corte” que `front/js/ui/escritorio.js:5`, donde es `(min-width: 720px)`. | Entre 720 y 1020 px la primera pintada es móvil y luego salta a laptop. Parpadeo, recálculo y sensación de app rota. Es el error visual más caro que tenemos. |
| 2 | **La documentación describe otra app.** | `docs/diseno.md:12-31,143-145` habla de fondo `#F3E6D3`, acento naranja `#B93A08`, apoyo azul marino y escritorio ≥1024 px. `front/css/tokens.css:52-56` y `front/css/escritorio.css:1` dicen verde bosque, ámbar y 720 px. `front/css/introduccion.css:1-2` aún dice “café + naranja”. | Cualquier persona que entre a mejorar “según el diseño” empeora el código. La guía no guía: desinforma. |
| 3 | **Tres paletas duplicadas.** | `front/css/tokens.css:264-323` redefine `--bg`, `--ink`, `--brand`, `--paper`, `--line`, `--glow` con literales en tres bloques: claro, `data-tema="oscuro"` y `prefers-color-scheme`. `index.html:52-70` vuelve a escribir `--carga-fondo`, `--carga-tinta`, `--carga-marca` a mano. | Cambiar un solo color exige tocar cuatro sitios. Ya pasó: el seguimiento quedó con fondo propio y hubo que quitarlo. El sistema no se sostiene solo. |
| 4 | **No hay escala tipográfica.** | `--texto-titulo: 22px`, `--texto-subtitulo: 18px`, `--texto-base: 15px`, `--texto-secundario: 13px` (`tokens.css:85-88`), pero aparecen 11, 11.5, 12.5, 14.5, 17, 22, 24, 28, 30, 38, 46, 78 y cinco `clamp()` distintos (`acceso.css`, `introduccion.css`, `layout.css:114,216`). | La jerarquía se decide ojo por ojo. Un título de 38 px convive con etiquetas de 11 px: eso no es estilo, es azar medido. |
| 5 | **Dos fuentes de título sin contrato.** | `--fuente-titulo` es Inter (`tokens.css:82`), pero la bienvenida y la introducción escriben `"Fraunces"` a mano (`acceso.css:115,241,513`; `introduccion.css:155,283,428,544`). | El usuario percibe dos productos distintos: “app” vs “folleto”. Y no hay token para decidir cuándo usar cada una. |
| 6 | **Colores fijos dentro de componentes.** | `front/css/inicio.css:43-56` mete `#24543e` y `#3c8a5a` en degradados; `components.css:242-254` usa `#b7821f` y `#8f1e18`; `verificar-entrega.css:41-105` escribe literals del tema oscuro; `pedidos.css:67-68` y `admin.css:55` copian RGB del acento. | El modo oscuro y el automático se parchean en vez de derivarse. Cada color suelto es una futura inconsistencia. |
| 7 | **Sombras y velos sin sistema.** | `mapa.css:52,61,93,123,184` tiene cinco sombras `0 2px 8px`, `0 4px 16px`, `0 -8px 28px` y un velo `rgb(24 24 27 / 10%)`; `layout.css:130,202,415` añade otras tres; `tokens.css:102-103` ya define `--sombra-1` y `--sombra-2`. | El mapa parece una pila de papeles sueltos. Lo flotante compite con lo que no flota. |
| 8 | **Tableta = teléfono con huecos.** | `layout.css:4-9` fija `--ancho-pantalla: 480px` y `escritorio.css:5-9` lo centra; solo el mapa se zafó con `mapa.css:37-40`. | En 720–1020 px, Inicio, Pedidos, Perfil y Mi taller siguen pareciendo un móvil perdido en una ventana grande. Ya lo arreglamos en el mapa; no lo arreglamos en el resto. |
| 9 | **Objetos táctiles por debajo del estándar que nosotros mismos declaramos.** | `--tactil-min: 44px` (`tokens.css:95`), pero `.barra__volver` mide 40 px (`layout.css:85-89`) y `.intro__boton` 40 px (`introduccion.css:93-101`). Etiquetas de 11 px en `acceso.css:158,227,303,367,492,925` e `introduccion.css:146,267,355,401`. | La app se ve “densa” en el lugar equivocado: no gana información, solo pierde legibilidad. |
| 10 | **Token semántico mal usado.** | `.boton` pone `color: var(--color-hueso)` (`components.css:89`) cuando el color correcto para texto sobre acento es `--color-sobre-color` (`tokens.css:130,182`). | Funciona por coincidencia en claro y en oscuro, pero se rompe en cuanto se ajuste la paleta. Es deuda disfrazada de bug que “no se ve”. |
| 11 | **Demasiada decoración compitiendo por atención.** | Costura SVG + grano + dos glows radiales + `backdrop-filter: blur()` en `acceso.css:42-49,70-82` e `introduccion.css:12-16,42-54,62-71`. | La bienvenida tiene personalidad; el resto de la app tiene ruido. Y el blur es costoso en móviles baratos. |
| 12 | **El botón del mapa ya estaba bien y casi lo rompemos.** | El panel quedó en abrir/cerrar con un solo `mapa__asa-lateral`. | Cualquier reajuste que “mejore” el asa agregando otro control es un paso atrás. Queda congelado. |

**Frase para el equipo:** tenemos buenas decisiones aisladas dentro de un sistema incoherente. El trabajo no es añadir, es **quitar excepciones**.

---

## 2. Norte visual: qué significa “profesional” aquí

1. **Una sola app, dos tonos:** la landing y el acceso pueden ser cálidos y narrativos; las pantallas de trabajo (Inicio, Buscar, Pedidos, Chats, Tablero, Perfil, Seguimiento) deben ser silenciosas y densas.
2. **Un solo acento:** verde bosque en claro, menta en oscuro. Ámbar solo para avance/información. Café y azul solo para distinguir Reparación y Limpieza. Ningún color nuevo.
3. **Una sola jerarquía:** título → subtítulo → cuerpo → secundario. Sin tamaños intermedios inventados.
4. **Una sola elevación:** borde de 1 px para todo lo que descansa; sombra solo para lo que flota (hoja del mapa, avisos, panel de filtros).
5. **Un solo corte:** 720 px, decidido antes del primer pintado y mantenido por el módulo.
6. **Un solo idioma de interacción:** una acción principal por pantalla, verbos claros, estados con icono + texto, foco visible siempre.

---

## 3. Propuesta de sistema

### 3.1 Tokens: una fuente de verdad

Mantener **todos los nombres actuales**. Cambiar solo cómo se derivan.

- En `front/css/tokens.css`, los alias de bienvenida/introducción deben apuntar a los tokens base, no repetir literales:
  - `--bg: var(--color-hueso)`
  - `--bg2: var(--color-superficie-suave)`
  - `--ink: var(--color-texto)`
  - `--brand: var(--color-cuero)`
  - `--brand-ink: var(--color-sobre-color)`
  - `--paper: var(--color-superficie)`
  - `--line: var(--color-borde)`
  - `--glow: color-mix(in srgb, var(--color-cuero) 20%, transparent)`
  - `--err`, `--ok`, `--stitch`, `--sh` derivados de `--color-error`, `--color-exito`, `--color-cuero` y `--sombra-2`.
- Reducir los tres bloques de `tokens.css:264-323` a **uno** para claro y una sola variación bajo `html[data-tema="oscuro"]`. El bloque de `prefers-color-scheme` puede desaparecer si `ui/tema.js` ya decide el tema efectivo; si se conserva, debe delegar en los mismos alias.
- `index.html` puede seguir teniendo colores en línea (pinta antes que los módulos), pero deben quedar **documentados como espejo intencional** y con una prueba que compare los valores con `tokens.css`. Hoy son una copia muda.

### 3.2 Tipografía: escala cerrada

Nuevos tokens, sin fuentes nuevas:

```
--fuente-texto: Inter
--fuente-titulo: Inter
--fuente-hero: Fraunces        /* solo acceso e introducción */
--texto-hero: clamp(36px, 6vw, 64px)
--texto-titulo: 22px
--texto-subtitulo: 18px
--texto-base: 15px
--texto-secundario: 13px
--texto-micro: 12px            /* mínimo absoluto; nada de 11px */
```

Reglas:

- Fraunces **solo** en `h1` de bienvenida/introducción y en cifras destacadas de esa misma zona.
- Inter para todos los títulos de pantalla, tarjetas, tablas y formularios.
- Ningún `font-size` literal en componentes nuevos; los existentes se migran por fases.
- `line-height`: 1.15 para hero, 1.25 para títulos, 1.5 para cuerpo.

### 3.3 Espacio, borde y elevación

- Usar solo `--espacio-1..4` (4/8/16/24) y añadir `--espacio-5: 32px` si hace falta separar secciones. Prohibido el `14px`, `18px`, `22px` suelto.
- Radio: `--radio-chico: 8px` para chips/campos, `--radio-tarjeta: 12px` para tarjetas, `999px` para píldoras. `--radio-grande: 16px` queda reservado para láminas grandes, no para tarjetas; nada suelto.
- Borde: `1px solid var(--color-borde)` para descansar; `--color-borde-fuerte` solo en hover/foco.
- Sombras: `--sombra-1` para descansar, `--sombra-2` para flotar. Borrar las `0 2px 8px rgb(...)` y `0 -8px 28px rgb(...)` de `mapa.css`, `layout.css` y `nuevo-front.css`.
- Botón principal: `color: var(--color-sobre-color)`, no `--color-hueso`.

### 3.4 Breakpoints y contenedor

- `antes-de-pintar.js:12` debe usar la misma consulta que `escritorio.js:5`. Mejor aún: exponer la consulta como un literal compartido y copiar ese valor con un comentario que diga explícitamente “sincronizar”.
- ≥1021 px: barra lateral 232 px con nombre; contenido centrado.
- 720–1020 px: barra lateral 72 px con iconos (lo ya logrado) **y contenedor de contenido de 760–880 px** para el resto de pantallas. El mapa sigue a sangre completa.
- <720 px: una columna, navegación inferior, sin cambios de forma.
- `data-vista="movil"` del admin sigue siendo una decisión explícita; documentar que fuerza ancho de teléfono incluso en ventana ancha.

### 3.5 Componentes base

Un solo conjunto en `components.css`, con estos estados obligatorios:

| Componente | Reposo | Hover | Foco | Deshabilitado | Cargando |
|---|---|---|---|---|---|
| Principal | acento + `--color-sobre-color` | `--color-cuero-oscuro` | `--anillo-foco` | opacidad 0.5, sin hover | `aria-busy`, texto “Enviando…” |
| Secundario | superficie + borde fuerte | fondo suave | `--anillo-foco` | borde tenue | igual |
| Texto | acento, sin borde | subrayado sutil | `--anillo-foco` | tenue | igual |
| Tarjeta | superficie + borde 1 px | borde fuerte | foco en su acción | — | esqueleto con `--color-arena` |

Tamaño mínimo 44×44 px para todo lo tocable, sin excepción. Etiquetas ≥12 px.

### 3.6 Bienvenida e introducción

- Mantener la costura y el grano, pero **un solo motivo por pantalla**: si hay costura visible, el glow baja al 10–12%; si hay glow, la costura se ata a una esquina, no cruza texto.
- El enlace “Conoce cómo funciona MiXanab” queda como texto secundario, no como tercer botón. Ya está bien ubicado; no duplicar CTA.
- La pantalla de carga conserva su animación actual; solo se alinea semánticamente con los tokens. No reintroducir la lámina que se rechazó.

### 3.7 Mapa y panel lateral

- Buscador + chips sobre **una sola superficie translúcida**, con un solo borde y una sola sombra. Hoy parecen tres objetos apilados.
- El botón `mapa__asa-lateral` sigue siendo **el único**; abre/cierra con ancho fijo. No se agrega arrastre, ni otro asa, ni estado “ampliado”.
- La ficha de la lista y el mapa siguen siendo procesos independientes: seleccionar desde la lista no reconstruye la lámina ni mueve el scroll.
- En móvil, la hoja puede subir cerca del tope; en escritorio, panel fijo 280–400 px.

### 3.8 Pantallas de trabajo

- **Seguimiento:** fondo plano del resto de la app; avance a la izquierda, resumen y acción principal a la derecha. Sin degradado, sin costura, sin glow.
- **Inicio:** el pedido en curso manda; los accesos Reparación/Limpieza pierden degradados propios y usan `--color-reparacion-suave` / `--color-limpieza-suave` con ícono del color fuerte.
- **Perfil / Mi taller:** una sola jerarquía de “Ajustes”; cerrar sesión vive únicamente en la fila de Sesión (ya corregido).
- **Pedidos e Historial:** densidad de tabla con filas de 44 px, sin sombras por fila, estado como píldora.

---

## 4. Plan por fases (implementación futura)

### P0 — Romper los bugs, no rediseñar

1. Sincronizar el corte 720 px en `front/js/antes-de-pintar.js`.
2. Actualizar `docs/diseno.md` y los comentarios de `introduccion.css` a la paleta bosque/ámbar y al corte real.
3. Derivar los alias de `tokens.css` desde los tokens base; quitar los tres bloques literales.
4. `.boton` usa `--color-sobre-color`.
5. `npm run cache:version` y commit separado.

**Aceptación:** en 720–1020 px no hay salto inicial; claro/oscuro/automático salen de los mismos valores; `npm test` sin cambios de expectativa visual.

### P1 — Sistema visual cerrado

6. Tokens de tipografía y escala; migrar 11/11.5/12.5 px → 12/13 px y 40 px → 44 px.
7. Unificar sombras en `--sombra-1`/`--sombra-2`.
8. Contenedor de 760–880 px para 720–1020 px fuera del mapa.
9. Superficie única para buscador/chips del mapa.

**Aceptación:** matriz 375 / 720 / 900 / 1020 / 1280 en tres temas; foco con Tab visible en todos los controles; sin `font-size` literal nuevo.

### P2 — Limpieza y remate

10. Revisar `nuevo-front.css`, `verificar-entrega.css`, `pedidos.css`, `admin.css` en busca de colores sueltos y reemplazarlos por tokens.
11. Reducir blur/glow en landing; una sola capa decorativa por pantalla.
12. Prueba de espejo entre `index.html` y `tokens.css` para la carga.
13. Cerrar este documento con capturas antes/después (cuando se implemente).

**Aceptación:** `npm run lint`, `npm test -- --runInBand`, `npm run cache:version`, y revisión en navegador con `prefers-reduced-motion`.

---

## 5. No tocar

- Backend, Supabase, SQL, auth ni reglas de negocio.
- Los dos modos (celular/laptop) ni el corte 720 px ya decidido.
- La tarjeta animada #6914 ni el flujo de introducción/acceso.
- El botón único del panel lateral del mapa.
- La decisión de selección independiente lista↔mapa en móvil.
- La animación de carga actual (la de lámina fue rechazada).
- Sin colores fijos nuevos: todo se deriva de `tokens.css`.

---

## 6. Validación futura

| Escenario | Qué mirar |
|---|---|
| 375 px, claro/oscuro/automático | Texto ≥12 px, targets ≥44 px, sin sombras compitiendo |
| 720–1020 px | Sin flash móvil→laptop; nav icon-only; contenido con más aire |
| ≥1021 px | Barra con nombres; mapa con panel fijo abrir/cerrar; botón visible |
| `#/acceso` → introducción | Carga original; un solo CTA principal; costura sin cruzar texto |
| “Ver seguimiento” | Fondo plano; sin costura ni degradado |
| Teclado y lector de pantalla | Foco visible, etiquetas accesibles en la nav compacta, un solo `Cerrar sesión` |
| `prefers-reduced-motion` | Sin animaciones decorativas; la funcionalidad intacta |

---

## 7. Cierre

La app ya tiene la paleta correcta, los flujos correctos y decisiones difíciles resueltas. Lo que le falta es **obediencia al sistema**. El reajuste profesional es, casi todo, borrar código duplicado y dejar que los tokens hagan su trabajo.

No hay que inventar una nueva MiXanab. Hay que dejar de dibujar cuatro MiXanab distintas sobre la misma.
