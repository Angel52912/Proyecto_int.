---
titulo: MiXanab · Rediseño de la introducción (estructura inspirada en pulpos.com)
version: 1.0
fecha: 2026-12-18
destinatario: OpenCode (modelo Big Pickle)
alcance: solo la introducción (landing) dentro de front/
referencia_de_estructura: https://pulpos.com/
sitio_actual: https://mixanab.vercel.app/
no_tocar: [backend, apis/, auth, pantalla de carga, pantalla de acceso, vistas internas de la app, mapa interno]
idioma: es-MX, trato de "tú"
---

# MiXanab: la introducción con la estructura de una página de producto profesional

## 0. Cómo usar este documento

1. Léelo completo antes de editar. Trabaja por **tareas** (T0 a T11, sección 9), en orden. Cada tarea trae **qué hacer** y **cómo comprobar**.
2. Si algo de este documento no coincide con el código real, **detente y pregunta**. No inventes.
3. **No inventes datos.** Todo número, reseña, precio, contacto o promesa que no esté en este documento se queda como `[CONFIRMAR]` y **no se publica** (sección 7).
4. No puedes ver el navegador. No digas "verificado visualmente"; lo que solo se compruebe en pantalla va a la lista de la sección 11.
5. Guarda **todos los archivos en UTF-8** y **no escribas archivos con redirecciones de consola** (`echo >`, `cat >`): ya hubo un error de acentos por eso (`rest├íuralo`). Usa tu herramienta de edición.
6. Rama de git aparte, un commit por tarea, sin `push`.

## 1. Contexto y límites del análisis

- **Objetivo:** que la introducción de MiXanab tenga el ritmo y los bloques de una página de producto moderna (como Pulpos): barra fija con anclas, hero con prueba social, cifras, selector de audiencia, bloques de funciones con visual, preguntas frecuentes, cierre con llamada a la acción y pie de página completo.
- **Qué se analizó:**
  - Pulpos: se leyó su texto y estructura. **No se pudieron ver sus estilos** (colores, tipografías, animaciones). Por eso este documento copia **estructura y orden**, no apariencia.
  - MiXanab: el sitio en vivo carga con JavaScript y no se pudo renderizar para el análisis. El estado actual (sección 3) se tomó de las últimas capturas (12/12/2026) y de la propuesta de reajuste visual del 16/12/2026. **T0 verifica el estado real en el código.**
- **Qué NO se copia de Pulpos:** textos, imágenes, ilustraciones, logotipos, marca, cifras ("+12,000 negocios"), calificaciones (Trustpilot, App Store), logos de prensa, banner de anuncio, mega menú, carruseles ni marquesinas. Tampoco se menciona a Pulpos en la página.
- **Qué se conserva siempre:** la identidad de MiXanab (verde bosque en claro, menta en oscuro, Fraunces solo en titulares de la introducción, Inter en el resto, costura y talón de entrada).

## 2. Qué se toma de Pulpos y cómo se adapta

| Patrón de Pulpos (estructura) | Adaptación en MiXanab | Decisión |
|---|---|---|
| Barra fija con menús, "Ingresar" y botón principal "Probar Gratis" | Barra fija con anclas simples + "Iniciar sesión" (borde) + "Crear cuenta" (sólido) | Adaptar |
| Banner superior de anuncio | No hay anuncio real | No copiar |
| Hero: píldora de prueba social, titular, subtítulo, botón principal + insignia, capturas del producto | Hero con titular actual, dos botones, píldora con dato real (92 %), tarjeta del pedido #6914 animada + mini tarjeta | Adaptar |
| Fila de logos de prensa (marquesina) | No hay prensa. Se reemplaza por una **franja de cifras** del informe del equipo | Sustituir |
| Selector de módulos ("Una plataforma, infinitas posibilidades") | Selector de **audiencia**: "Para talleres" / "Para clientes" | Adaptar |
| Bloques de funciones con 3 puntos, imagen y 2 botones | 3 filas alternadas por audiencia, visual real de la app y un botón | Adaptar |
| Lista de capacidades en chips | Chips "Todo en un solo lugar" (solo funciones que existen) | Adaptar |
| Cifras + calificaciones + 6 testimonios | Solo el testimonio **real** que tenemos (1). Sin calificaciones inventadas | Reducir |
| Precios solo en página aparte | No hay precios en la introducción | Igual |
| Preguntas frecuentes en acordeón | FAQ en acordeón con respuestas verificadas | Adaptar |
| CTA final con insignias de tienda de apps | CTA final en talón + 2 botones (sin insignias) | Adaptar |
| Contacto (WhatsApp y correo) | Contacto **solo si el equipo da los datos** | Condicional |
| Pie de 4 columnas | Pie de 3 columnas + línea legal | Adaptar |

## 3. Estado actual de la introducción (verificar en T0)

Última versión conocida, en orden: barra fija (logotipo, Iniciar sesión, Crear cuenta) → hero (eyebrow, titular, texto, botón "Registrar mi taller", enlace "Crea tu cuenta de cliente", tarjeta del pedido #6914 animada) → "Lo que pasa hoy" (4 cifras + fuente) → "Por qué MiXanab" (3 tarjetas, si ya se aplicó) → "Qué te damos" (6 tarjetas) → testimonio → "Cómo empiezas" (3 pasos) → cierre con botón → pie. Decoración: curvas punteadas, hileras de "x", grano en escritorio.

Flujo de la app (no se toca): pantalla de carga → bienvenida/acceso (`#/acceso`) con un enlace "Conoce cómo funciona MiXanab" que lleva a la introducción.

## 4. Decisiones: conservar, quitar, cambiar, mover, agregar

### 4.1 Conservar (no se toca el contenido ni el comportamiento)
- Barra fija con logotipo, "Iniciar sesión" y "Crear cuenta". **"Iniciar sesión" aparece solo en la barra.**
- Eyebrow, titular ("Que te encuentren los clientes que hoy *pasan de largo.*") y texto de apoyo del hero.
- La **tarjeta del pedido #6914 con sus 4 fases animadas** (3 s por fase, pausa con la pestaña oculta, estática con `prefers-reduced-motion`).
- Datos del informe: 80 %, 70 %, 92 %, 45 %, el 65 % de ENDUTIH, "90 % de los talleres es invisible en internet" y "menos del 15 % de los clientes logra conectar con un taller".
- Sección "Por qué MiXanab" (3 tarjetas: Para tu taller / Para tus clientes / Si nada cambia).
- Testimonio: "Si usted estuviera en internet, *tendría fila de gente aquí afuera.*"
- "Cómo empiezas" (3 pasos), el cierre y el lema "No lo tires, restáuralo.".
- Tokens, tipografías, talón (muesca, ojal, borde punteado) y la costura **con la regla de no cruzar texto** (≥ 16 px de cualquier texto).

### 4.2 Quitar
- El enlace suelto "¿Vienes a reparar algo? Crea tu cuenta de cliente": pasa a ser **botón secundario** del hero.
- Las 6 tarjetas planas de "Qué te damos": se reemplazan por la sección de audiencia con filas y visuales, más los chips.
- Doble decoración en una misma sección (costura + glow + blur). **Una sola capa decorativa por sección.** Quita `backdrop-filter: blur()` salvo en la barra fija, si ya existe.
- Cualquier "Iniciar sesión" adicional fuera de la barra.

### 4.3 Cambiar
- **Hero:** agregar botón secundario, microtexto, píldora con dato real y una mini tarjeta decorativa.
- **Barra fija:** agregar anclas (solo ≥ 720 px).
- **Cifras:** de sección grande a **franja compacta** bajo el hero.
- **Cierre:** de un solo botón a talón con dos botones y contacto condicional.
- **Pie:** de una línea a columnas.

### 4.4 Mover
1. "Lo que pasa hoy" → **justo debajo del hero**, como franja de cifras.
2. "Por qué MiXanab" → **después** de los bloques de funciones y los chips.
3. Testimonio → **después de "Por qué MiXanab"**.
4. "Cómo empiezas" → **después del testimonio**, antes de las preguntas frecuentes.

### 4.5 Agregar (viene de Pulpos)
- Selector de audiencia con 3 filas por audiencia y su visual.
- Chips "Todo en un solo lugar".
- Preguntas frecuentes en acordeón.
- Contacto (condicional) y pie por columnas.

## 5. Orden final de la introducción

```
[BARRA FIJA]  Logo · Para talleres · Para clientes · Cómo funciona · Preguntas · [Iniciar sesión] [Crear cuenta]
S1  HERO            texto + 2 botones + píldora 92 %   |   tarjeta pedido #6914 (animada) + mini tarjeta
S2  FRANJA CIFRAS   "Tus clientes sí te buscan. Pero no te encuentran."   80 % · 70 % · 92 % · 45 %
S3  UNA APP, DOS LADOS   [Para talleres | Para clientes]   3 filas alternadas (texto/visual) + botón
S4  TODO EN UN SOLO LUGAR   chips de capacidades
S5  POR QUÉ MIXANAB   3 tarjetas
S6  TESTIMONIO
S7  CÓMO EMPIEZAS     3 pasos + botón
S8  PREGUNTAS FRECUENTES   acordeón
S9  CIERRE (talón)    titular + 2 botones + contacto (condicional)
S10 PIE               3 columnas + línea legal
```

Anclas: `#para-talleres` y `#para-clientes` → S3 (abren la pestaña correspondiente), `#como-funciona` → S7, `#preguntas` → S8.

## 6. Especificación por sección

### Reglas comunes
- Usa los tokens existentes (color, tipografía, espacio, borde, sombra). **Cero colores fijos nuevos.**
- Cortes: **720 px** para dos columnas; **1021 px** para rejillas de 3 o 4 columnas. Si el proyecto ya define otros, úsalos.
- Espaciado vertical entre secciones: `--espacio-5` (32 px) o el mayor token existente; mismo ritmo en todas.
- Cada sección empieza con eyebrow en micro-texto (≥ 12 px) y un `h2`. Un solo `h1` en la página (el del hero).
- Aparición al hacer scroll con la utilidad **que ya existe** (IntersectionObserver); sin animaciones nuevas en bucle. Con `prefers-reduced-motion`, sin animaciones.
- Botones ≥ 44 px de alto. Textos ≥ 12 px.

### Barra fija
- Izquierda: logotipo. Centro (solo ≥ 720 px): enlaces `Para talleres`, `Para clientes`, `Cómo funciona`, `Preguntas`. Derecha: `Iniciar sesión` (secundario) y `Crear cuenta` (principal).
- En < 720 px: solo logotipo y los dos botones, sin menú hamburguesa.
- `scroll-padding-top` igual a la altura de la barra para que las anclas no queden tapadas. Desplazamiento suave solo sin `prefers-reduced-motion`.
- Enlace activo según la sección visible (opcional; si se hace, con `aria-current="true"`).

### S1 Hero
- Eyebrow y titular: **sin cambios**. Texto: "MiXanab pone tu taller en el mapa, recibe solicitudes con fotografías del daño y acompaña cada pedido, fase a fase. Solo necesitas tu celular." (trato de tú, coherente con el resto de la página).
- Botones: principal **"Registrar mi taller"** (va a Crear cuenta con rol artesano si el flujo ya lo permite) y secundario **"Busco un taller"** (Crear cuenta, rol cliente). Lado a lado desde 400 px; apilados por debajo.
- Microtexto bajo los botones: **"Crea tu cuenta con correo o con Google."** (13 px, atenuado).
- Píldora de prueba social: ícono de palomita + **"El 92 % de los clientes prefiere reparar antes que tirar"**. Sin avatares ni cifras de usuarios.
- Visual (derecha): tarjeta #6914 como referencia del flujo (decorativa). Incluye una imagen de referencia del calzado para que no se vea vacía. Mini tarjeta decorativa estática, solo ≥ 720 px, `aria-hidden="true"`, ligeramente encimada en la esquina inferior izquierda de la tarjeta principal, con texto `Nueva solicitud` / `Botas de cuero` / `3 fotos adjuntas` / `Responder` y una miniatura de referencia. Sin animación propia ni cifras.
- En móvil: texto, botones y píldora primero; la tarjeta debajo.

### S2 Franja de cifras
- `h2`: **"Tus clientes sí te buscan. Pero no te encuentran."**
- Cuatro cifras en Fraunces, grandes, con una línea de texto cada una:
  - **80 %** de los jóvenes busca primero en internet cuando algo se les rompe.
  - **70 %** se rinde y compra nuevo si no encuentra un taller cerca.
  - **92 %** prefiere reparar antes que tirar. La demanda ya existe.
  - **45 %** de caída en los ingresos netos de los talleres tradicionales en la última década.
- Rejilla: 4 columnas ≥ 1021 px; 2 × 2 por debajo.
- Línea de fuente (12–13 px): "Fuente: investigación del equipo MiXanab en Mérida; el 65 % de los comercios de servicios no usa herramientas digitales (ENDUTIH)."
- Estilo: tarjetas planas con borde de 1 px (no sombra). **Sin costura** dentro de estas tarjetas (la costura queda como decoración de fondo en otra parte).

### S3 Una app, dos lados
- Eyebrow: "Dos formas de usarla". `h2`: **"Una app, dos lados"**. Texto: "Talleres y clientes en el mismo lugar."
- Control de pestañas (segmentado) con **"Para talleres"** (activa por defecto) y **"Para clientes"**.
- **Mejora progresiva:** sin JavaScript, se muestran **ambos paneles apilados** (cada uno con su título). Con JavaScript se activan las pestañas.
- Marcado de referencia:
```html
<div class="audiencia" data-tabs>
  <div role="tablist" aria-label="Elige tu perfil">
    <button role="tab" id="tab-talleres" aria-selected="true"  aria-controls="panel-talleres"  type="button">Para talleres</button>
    <button role="tab" id="tab-clientes" aria-selected="false" aria-controls="panel-clientes" type="button" tabindex="-1">Para clientes</button>
  </div>
  <section role="tabpanel" id="panel-talleres" aria-labelledby="tab-talleres"> … </section>
  <section role="tabpanel" id="panel-clientes" aria-labelledby="tab-clientes" hidden> … </section>
</div>
```
- Teclado: flechas izquierda/derecha cambian de pestaña, `Home`/`End` van a la primera/última. La pestaña activa tiene `tabindex="0"`; las demás, `-1`.
- Las anclas `#para-talleres` y `#para-clientes` abren esa pestaña y hacen scroll a S3.
- Cada panel: **3 filas alternadas** (texto | visual, visual | texto, texto | visual) y un botón al final. En móvil: visual arriba, texto abajo, una columna.

**Panel "Para talleres"**
1. **Aparece en el mapa, donde la gente ya busca.** "Tu taller con dirección, horario, fotos, servicios y precio inicial. Los clientes de Mérida te encuentran por colonia, por tipo de servicio o porque estás disponible ahora." → visual `mapa`.
2. **Recibe solicitudes con fotos y cotiza desde el celular.** "El cliente cuenta qué le pasó a su calzado y sube fotos. Tú respondes con presupuesto y fecha de entrega, y conversas con el cliente en el chat de la app." → visual `chat-presupuesto`.
3. **Lleva cada pedido por fases.** "Inspección, desinfección / pretratamiento, limpieza / reparación y secado / detallado. Subes una foto en cada cambio de fase y tu cliente ve el avance." → visual `seguimiento`.
- Botón: **"Registrar mi taller"**.

**Panel "Para clientes"**
1. **Encuentra un taller cerca de ti.** "Mira talleres de calzado y talabartería en el mapa de Mérida, con calificación, distancia, precio inicial y si están disponibles." → visual `mapa`.
2. **Pide tu cotización con fotos.** "Describe qué le pasó a tu calzado, adjunta fotos y recibe un presupuesto con monto y fecha de entrega. Pagas al recoger." → visual `chat-presupuesto`.
3. **Sigue tu pedido paso a paso.** "Consulta en qué fase está tu reparación y recibe una foto en cada cambio." → visual `seguimiento`.
- Botón: **"Buscar un taller"**.

**Visuales**
- Preferido: **capturas reales** de la app en un marco de teléfono (CSS, sin imagen de marco). Archivos en `front/assets/intro/`: `mapa`, `chat-presupuesto`, `seguimiento`, en WebP (y AVIF si ya se usa), dos tamaños (800 y 1600 px de ancho), ≤ 150 KB el pequeño. Ver el Anexo A.
- `<img>` con `width` y `height` (sin saltos de diseño), `loading="lazy"`, `decoding="async"`, `alt` descriptivo ("Mapa de Mérida con talleres cercanos y su calificación").
- **Si las capturas aún no existen:** usa un **marcador de posición** con el mismo tamaño (recuadro con `--accent-soft`, ícono y texto "Captura pendiente"), registra en el reporte qué falta y **no lo dejes en producción sin avisar**.
- Las capturas son del tema oscuro; ponlas en un marco con fondo propio para que se lean bien también en tema claro.

### S4 Todo en un solo lugar
- `h2`: **"Todo en un solo lugar"**. Lista (`<ul>`) de chips **no interactivos**, centrados, que envuelven en varias líneas:
  Perfil del taller · Mapa de Mérida · Catálogo con precios iniciales · Solicitudes con fotos · Presupuestos con fecha · Chat directo · Seguimiento por fases · Avisos · Calificaciones · Pago al recoger · Tema claro y oscuro · Funciona en tu celular
- **No agregues** chips de funciones que no existan (por ejemplo WhatsApp) hasta que se confirme (sección 7).
- Chip: borde de 1 px, relleno suave, texto 14 px, alto 36–40 px.

### S5 Por qué MiXanab (se conserva el contenido)
- `h2`: "Tu oficio no se acaba. Solo necesita que lo encuentren."
- 3 tarjetas: **Para tu taller** (visibilidad más allá de los clientes de tu calle, tu información en un solo lugar, competir con grandes franquicias) · **Para tus clientes** (encuentran tu taller y piden su servicio desde el celular, como ya están acostumbrados) · **Si nada cambia** (cada taller que cierra se lleva conocimientos de generaciones; MiXanab moderniza el oficio y lo mantiene vivo).
- 3 columnas ≥ 1021 px; 1 columna por debajo.

### S6 Testimonio
- Cita grande en Fraunces: "Si usted estuviera en internet, *tendría fila de gente aquí afuera.*" y debajo: "Lo que le dicen los clientes jóvenes a un reparador que entrevistamos."
- **Solo este testimonio.** No agregues otros ni nombres.

### S7 Cómo empiezas
- `id="como-funciona"`. `h2`: "Tres pasos para poner tu taller en el mapa".
- 1 **Crea tu cuenta**: Elige "Soy artesano" y verifica tu correo. · 2 **Arma tu taller**: Nombre, fotos, horario y precio inicial. · 3 **Recibe y entrega**: Atiende solicitudes por fases. El cliente paga al recoger.
- Botón debajo: **"Registrar mi taller"**.

### S8 Preguntas frecuentes
- `id="preguntas"`. `h2`: **"Preguntas frecuentes"**.
- Acordeón con `<details>` y `<summary>` nativos (sin librerías). `summary` con alto mínimo de 44 px, marcador propio con chevron que gira al abrir, foco visible. Intenta agrupar con `name="faq"` para que solo una esté abierta; si el navegador no lo soporta, no pasa nada.
- Preguntas y respuestas (publicar **solo estas**; el resto va a la sección 7):
  1. **¿Necesito saber de tecnología?** No. MiXanab funciona en celulares sencillos y con poca conexión. Si ya usas WhatsApp, puedes usar MiXanab.
  2. **¿Funciona en mi celular?** Sí. Es una app web que se adapta al celular y a la computadora, y no necesitas descargarla de una tienda.
  3. **¿Cómo se paga el servicio?** El cliente paga al recoger su pedido, directamente en el taller.
  4. **¿Cómo sé si un taller es de confianza?** Cada taller muestra calificación, fotos y servicios, y puedes seguir tu pedido por fases, con una foto en cada cambio.
  5. **¿Funciona fuera de Mérida?** Por ahora MiXanab opera en Mérida, Yucatán.
  6. **¿Puedo cambiar de rol después?** El rol se define al crear la cuenta y no se puede cambiar después.
- **No publiques** "¿Cuánto cuesta?" hasta que el equipo dé la respuesta (sección 7).

### S9 Cierre
- Bloque con el estilo de talón (muesca, ojal, borde punteado), centrado.
- `h2`: **"Tu oficio tiene clientes. Ayúdalos a encontrarte."**
- Botones: **"Registrar mi taller"** (principal) y **"Busco un taller"** (secundario).
- Contacto: línea "¿Dudas? Escríbenos." con WhatsApp y correo **solo si el equipo entrega los datos**. Si no, omite la línea completa.

### S10 Pie
- Columna 1: logotipo y "No lo tires, restáuralo." · Columna 2 **Producto**: Para talleres, Para clientes, Cómo funciona, Preguntas · Columna 3 **Cuenta**: Crear cuenta, Términos y condiciones, Aviso de privacidad (**solo si esas rutas existen**; si no, omítelas).
- **No pongas "Iniciar sesión" en el pie.** Línea final: "© 2026 MiXanab · Mérida, Yuc."
- 3 columnas ≥ 720 px; 1 columna por debajo.

## 7. Datos y textos por confirmar (no inventar; no publicar hasta tenerlos)

| Tema | Qué falta | Mientras tanto |
|---|---|---|
| Precio / costo para talleres | Si es gratis, comisión o suscripción | **No** publicar la pregunta "¿Cuánto cuesta?" ni mencionar precios |
| Contacto | WhatsApp y/o correo del equipo | Omitir la línea de contacto |
| WhatsApp directo | Si existe botón con folio cargado | No mencionarlo (ni chip ni FAQ) |
| Cifras | Que 80 %, 70 %, 92 %, 45 %, 65 %, 90 % y 15 % sigan siendo las del informe | Publicar como están y listar en el reporte para revisión |
| Rutas legales | Que existan Términos y Aviso de privacidad | Omitir enlaces si no existen |
| Calificaciones y reseñas | Que sean reales y visibles en la app | Usar solo la palabra "calificación" como en la app |
| Capturas | Las 3 imágenes del Anexo A | Marcadores de posición |
| Instalar como app (PWA) | Si se quiere un botón "Instalar" | **Fuera de alcance** por ahora |

## 8. Reglas técnicas

- **Responsive:** funciona de 360 a 1920 px, sin scroll horizontal. Dos columnas desde 720 px; 3 o 4 desde 1021 px.
- **Rendimiento (celulares básicos y poco internet):** imágenes WebP con tamaños y `lazy`; **sin** video, **sin** carruseles o marquesinas, **sin** librerías nuevas de animación o iconos, **sin** `backdrop-filter` salvo en la barra fija. Fraunces e Inter solo con los pesos que ya se cargan (alojados en el proyecto).
- **Accesibilidad:** un solo `h1`; jerarquía `h2` por sección; pestañas con `role=tablist/tab/tabpanel`, `aria-selected` y teclado; FAQ nativa; foco visible en todo; contraste ≥ 4.5:1 en claro, oscuro y automático; elementos decorativos con `aria-hidden="true"`; sin `aria-live` en la tarjeta animada.
- **Costura/decoración:** una sola capa por sección; ningún trazo a menos de 16 px de texto. Si existe `docs/auditar-costura.js`, úsalo; si no, créalo según la sección 11.
- **Movimiento:** `prefers-reduced-motion` desactiva animaciones y el desplazamiento suave.
- **Tema:** respeta Automático/Claro/Oscuro con el mecanismo actual; sin destellos.
- **No tocar:** backend, `apis/`, autenticación, pantalla de carga, pantalla de acceso, vistas internas de la app, mapa interno, ni los dos modos celular/laptop de la app. No cambies el corte de 720 px.
- **Rutas:** los botones usan las rutas y flujos **existentes** de Crear cuenta e Iniciar sesión. No crees rutas nuevas para la introducción.

## 9. Plan de tareas (en orden)

**T0. Inventario y rama.** Crea rama `feat/intro-estilo-producto`. Localiza: archivo y ruta de la introducción, su CSS, la barra fija, la tarjeta #6914 y su JS, la decoración de costura, la utilidad de aparición al hacer scroll, los tokens, los botones de Crear cuenta y los flujos de rol. Anota cómo llegar a la introducción desde el acceso ("Conoce cómo funciona MiXanab"). Escribe el inventario y la lista de secciones realmente existentes.
*Comprobar:* inventario escrito; diferencias con la sección 3 anotadas.

**T1. Barra fija con anclas.** Sección 6, "Barra fija". Agrega los ids de sección y `scroll-padding-top`.
*Comprobar:* anclas apuntan a ids existentes; en < 720 px no hay anclas ni hamburguesa; un solo "Iniciar sesión".

**T2. Hero.** Botón secundario, microtexto, píldora, mini tarjeta. Tarjeta #6914 intacta.
*Comprobar:* el ciclo de fases sigue igual; con `prefers-reduced-motion` queda estática en Fase 2.

**T3. Franja de cifras (mover y compactar).** Mueve la sección debajo del hero y conviértela en rejilla compacta. Conserva textos y fuente.
*Comprobar:* mismas cifras y textos; 4 columnas ≥ 1021 px y 2 × 2 por debajo.

**T4. Una app, dos lados.** Pestañas, 6 filas (3 por audiencia), visuales o marcadores y botones. Implementa mejora progresiva (sin JS, ambos paneles visibles).
*Comprobar:* teclado completo; anclas `#para-talleres` y `#para-clientes` abren su pestaña; sin saltos de diseño por imágenes.

**T5. Chips.** Lista de la sección 6 (S4).
*Comprobar:* ningún chip de función no confirmada.

**T6. Reordenar.** "Por qué MiXanab" → testimonio → "Cómo empiezas" después de los chips. Elimina las 6 tarjetas de "Qué te damos" ya reemplazadas.
*Comprobar:* orden final igual a la sección 5; ningún contenido duplicado.

**T7. Preguntas frecuentes.** Las 6 respuestas de la sección 6 (S8).
*Comprobar:* todo con teclado; sin la pregunta de precio.

**T8. Cierre y pie.** Bloque en talón, dos botones, contacto condicional y pie de 3 columnas.
*Comprobar:* sin "Iniciar sesión" en el pie; enlaces legales solo si existen.

**T9. Limpieza visual.** Una capa decorativa por sección; quita bloques de CSS que quedaron sin uso por T3 y T6 **solo si nada más los usa** (búscalos antes de borrar); revisa costura contra texto.
*Comprobar:* `auditar-costura.js` preparado; sin colores fijos nuevos (`grep` de hex en el CSS agregado).

**T10. Calidad.** Accesibilidad y rendimiento de la sección 8. Ejecuta lo que el proyecto tenga: `npm run lint`, `npm test -- --runInBand` y, al final, `npm run cache:version` (commit aparte).
*Comprobar:* sin errores de lint ni pruebas rotas.

**T11. Reporte (sección 12).**

## 10. Criterios de aceptación

- [ ] La introducción sigue el orden de la sección 5.
- [ ] Barra fija con anclas; un solo "Iniciar sesión" en toda la introducción.
- [ ] Hero con dos botones, microtexto, píldora y tarjeta #6914 animada sin cambios de comportamiento.
- [ ] Franja de cifras con los mismos datos del informe y su fuente.
- [ ] Pestañas "Para talleres" / "Para clientes" accesibles por teclado y con mejora progresiva.
- [ ] Ningún dato, calificación, precio, contacto o función inventados; lo pendiente quedó fuera.
- [ ] FAQ con 6 preguntas verificadas; sin la de precio.
- [ ] Sin carruseles, marquesinas, video, librerías nuevas ni colores fijos nuevos.
- [ ] Sin scroll horizontal de 360 a 1920 px; claro, oscuro y automático correctos.
- [ ] Ningún archivo de backend, acceso, carga o vistas internas modificado.
- [ ] Archivos en UTF-8 y acentos correctos.

## 11. Para probar en el navegador (lo hace el usuario)

- Anchos: 360, 390, 720, 900, 1021, 1280, 1440 y 1920 px, arrastrando el ancho de forma continua; temas claro, oscuro y automático.
- Barra fija: no tapa títulos al usar las anclas; botones llevan a Crear cuenta e Iniciar sesión.
- Hero: la tarjeta recorre las 4 fases; con `prefers-reduced-motion` se queda quieta.
- Pestañas: ratón, teclado y apagando JavaScript (ambos paneles visibles).
- FAQ: abrir y cerrar con teclado.
- Costura: pegar `docs/auditar-costura.js` en la consola de la introducción. Resultado esperado: "Sin choques con texto". Si el archivo no existe, crearlo con este código:
```js
(function auditarCostura(selector = '.deco', margen = 16) {
  const svg = document.querySelector(selector);
  if (!svg) return console.warn('No encontré', selector);
  const textos = [...document.querySelectorAll('h1,h2,h3,h4,p,label,a,summary,.logo')]
    .filter(el => !svg.contains(el) && el.offsetParent !== null)
    .map(el => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ r }) => r.width > 0 && r.height > 0);
  const choques = [];
  svg.querySelectorAll('path, line, circle, polyline').forEach(f => {
    if (typeof f.getTotalLength !== 'function') return;
    const m = f.getScreenCTM(); if (!m) return;
    for (let d = 0, L = f.getTotalLength(); d <= L; d += 6) {
      const p = f.getPointAtLength(d);
      const x = m.a * p.x + m.c * p.y + m.e, y = m.b * p.x + m.d * p.y + m.f;
      const g = textos.find(({ r }) => x > r.left - margen && x < r.right + margen && y > r.top - margen && y < r.bottom + margen);
      if (g) { choques.push({ texto: g.el.textContent.trim().slice(0, 40), x: Math.round(x), y: Math.round(y) }); break; }
    }
  });
  console.table(choques);
  console.log(choques.length ? choques.length + ' choque(s) con texto' : 'Sin choques con texto');
})();
```
- Imágenes: ninguna rota; sin saltos de diseño al cargar.

## 12. Entrega (reporte final)

1. Resumen por tarea (qué hiciste y en qué archivos).
2. Lista de lo que **conservaste, quitaste, cambiaste, moviste y agregaste**, con archivo y motivo de cada **eliminación**.
3. Datos pendientes de la sección 7 que quedaron fuera y por qué.
4. Marcadores de posición que quedaron (si faltan capturas).
5. Excepciones o decisiones tomadas donde el documento dejó margen.
6. Lista "Para probar en el navegador" con lo que no pudiste comprobar.
7. Pendientes para el equipo (precios, contacto, capturas, cifras).

## Anexo A. Capturas que debe entregar el usuario

| Archivo | Qué mostrar | Notas |
|---|---|---|
| `mapa` | Vista Buscar: mapa de Mérida con lista de talleres, calificación, distancia y "desde $" | Captura en laptop o celular; sin datos personales |
| `chat-presupuesto` | Chat con tarjeta de presupuesto (monto, "Pagas al recoger", fecha de entrega) | Usa datos de ejemplo coherentes (fecha cercana, no 2028) |
| `seguimiento` | Pantalla de seguimiento con las 4 fases | Fase 2 o 3 activa |

Entrégalas en PNG; OpenCode las convierte a WebP (800 y 1600 px de ancho) en `front/assets/intro/`.