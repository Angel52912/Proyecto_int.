# Reporte final: rediseño de la introducción de MiXanab

Rama: `feat/intro-estilo-producto`, creada desde `fix/seguimiento-fondo`. Sin `push`.
Especificación seguida: `docs/Front_2/cambios1.md`. Alcance: solo `front/` y documentación.

## 1. Resumen por tarea

| Tarea | Commit | Qué se hizo y dónde |
| --- | --- | --- |
| T0 | `c6fe8a5` | Inventario y diferencias con el estado previo, en `docs/Front_2/inventario-introduccion.md`. La investigación se hizo antes de editar; el documento se escribió al cierre. |
| T1 | `0503414` | Anclas en la barra, `scroll-padding-top: 72px` y desplazamiento suave solo sin `prefers-reduced-motion`; id `como-funciona`. `introduccion.js`, `introduccion.css`, `introduccion.test.js`. |
| T2 | `0557351` | Hero con dos botones, microtexto, píldora del 92 % y mini tarjeta decorativa. Tarjeta #6914 sin cambios de comportamiento. |
| T3 | `c2a56d3` | «Lo que pasa hoy» convertido en franja compacta con los textos de S2; rejilla 2 × 2 y 4 columnas desde 1021 px. |
| T4 | `57213cb` | Pestañas «Para talleres» / «Para clientes», 3 filas por panel con visuales y botón; teclado completo, anclas `#para-*` y mejora progresiva. |
| T5 | `7c97ecc` | 12 chips de capacidades reales, no interactivos. |
| T6 | `468f317` | Eliminación de las 6 tarjetas planas; sección «Por qué MiXanab» reordenada; pasos y CTA ajustados a S7. |
| T7 | `3326b13` | FAQ nativa con 6 preguntas verificadas, `<details name="faq">`, chevron propio y foco visible. |
| T8 | `920947e` | Cierre en talón con dos botones y pie de 3 columnas con línea legal. |
| T9 | `c89d6c3` | CSS sin uso eliminado, `docs/auditar-costura.js` actualizado para incluir `summary` y prueba de ids/anclas. |
| T10 | `a37460d` | `npm run lint` sin errores y `npm test -- --runInBand` con 58 suites y 630 pruebas en verde. `CACHE_VERSION` recalculado: `mixanab-ui-aed55ab52b` (`sw.js`), en commit aparte. |
| T11 | este documento | Reporte de entrega. |

Archivos de código modificados: `front/js/features/auth/pages/introduccion.js`, `front/css/introduccion.css`, `front/tests/unit/introduccion.test.js`, `docs/auditar-costura.js` y `sw.js`. Documentos nuevos: `docs/Front_2/inventario-introduccion.md` y este reporte. No se modificaron backend, `apis/`, autenticación, pantalla de carga, pantalla de acceso, vistas internas ni mapa interno.

## 2. Conservado, quitado, cambiado, movido y agregado

### Conservado
- Identidad MiXanab: tokens, Fraunces solo en titulares, Inter en el resto, costura y talón con ojal/borde punteado.
- Barra fija con marca, un solo «Iniciar sesión» y «Crear cuenta».
- Eyebrow, titular y texto de apoyo del hero, y la tarjeta del pedido #6914 con sus 4 fases, pausa con pestaña oculta y estado estático en Fase 2 con `prefers-reduced-motion`.
- Las cifras del informe y su fuente; el testimonio real; el lema «No lo tires, restáuralo.».
- La sección «Por qué MiXanab» con sus 3 tarjetas.

### Quitado (y motivo)
- El enlace suelto «¿Vienes a reparar algo? Crea tu cuenta de cliente»: 4.2 lo reemplaza por el botón secundario «Busco un taller».
- Las 6 tarjetas de «Qué te damos»: 4.2 las reemplaza por las filas de audiencia y los chips; su información ya estaba cubierta en las filas, los chips y la FAQ.
- El párrafo adicional «En Mérida, nueve de cada diez talleres no tienen presencia en internet...»: S2 define la franja como 4 cifras + fuente y la cifra del 90 % queda pendiente de confirmación (sección 7).
- El bloque CSS huérfano de esas tarjetas (`.intro-servicios`, `.intro-servicio*`, `.intro-cierre-texto`, `.intro-seccion--alterna`), el de la muestra antigua (`.intro-muestra__grid`, `__bloque`, `__rol`, `__subtitulo`, `__puntos`), los marcadores nunca usados (`.intro-audiencia__marcador*`) y el enlace retirado del hero (`.intro-hero__enlace`). Se buscó cada selector antes de borrarlo; `.intro-muestra__lead` se conserva porque sigue en uso en S3.
- El glow del cierre y el blur fuera de la barra: 4.2 pide una sola capa decorativa por sección. `backdrop-filter` queda solo en la barra fija.

### Cambiado
- Hero: botón secundario, microtexto de 13 px, píldora con palomita y mini tarjeta solo desde 720 px (`aria-hidden`, sin animación propia).
- Cifras: tarjetas planas con borde de 1 px, sin sombra; textos y fuente según S2.
- Pasos y cierre: redactados en «tú» con los textos exactos de S7 y S9; el testimonio conserva «usted» porque S6 lo transcribe así.
- Pie: de una línea a tres columnas, con «Cuenta y legal» sin enlaces legales (no existen).
- `docs/auditar-costura.js`: ya existía y usaba `.costura`; se añadió `summary` a la lista de textos para cubrir la FAQ.

### Movido
Orden final verificado en una prueba de posiciones relativas: barra → S1 hero → S2 cifras → S3 audiencia → S4 chips → S5 por qué → S6 testimonio → S7 cómo empiezas → S8 preguntas → S9 cierre → S10 pie. «Por qué MiXanab», el testimonio y «Cómo empiezas» se movieron más abajo; las cifras subieron justo bajo el hero.

### Agregado
- Anclas de barra y pie hacia `#para-talleres`, `#para-clientes`, `#como-funciona` y `#preguntas`.
- Control de pestañas accesible, 6 filas con visuales, CTA por panel y 12 chips.
- FAQ con acordeón nativo y 6 respuestas.
- Cierre en talón con dos botones, pie por columnas y línea legal «© 2026 MiXanab · Mérida, Yuc.».
- Pruebas unitarias para orden, anclas, ids únicos, FAQ, pie y pestañas.

## 3. Datos pendientes que quedaron fuera

- Precio o costo para talleres: no se publicó la pregunta «¿Cuánto cuesta?» ni se mencionaron precios de la app.
- Contacto (WhatsApp y correo): no se publicó la línea «¿Dudas? Escríbenos.».
- WhatsApp directo con folio cargado: no se mencionó como chip ni como función; la única aparición de WhatsApp es la respuesta verificada de la FAQ, que S8 pide textualmente.
- Calificaciones y reseñas: solo se usa la palabra «calificación» tal como aparece en la app; no se agregaron reseñas ni puntajes externos.
- Cifras 80 %, 70 %, 92 %, 45 %, 65 %, 90 % y 15 %: se publican las que S2 especifica; quedan en revisión para el equipo.
- Rutas legales: no existen, así que no hay enlaces a Términos ni Aviso de privacidad.
- Instalar como app (PWA): fuera de alcance.

## 4. Capturas integradas

Las filas de S3 usan capturas reales de la app en vista de escritorio (1440×900), tomadas con el modo simulado local y guardadas como WebP en `front/assets/intro/` (`mapa-pc.webp`, `chat-presupuesto-pc.webp`, `seguimiento-pc.webp`). Se integran con `<img>` con `width`, `height`, `loading="lazy"`, `decoding="async"` y `alt` descriptivo.

Nota: son capturas de la interfaz con datos de ejemplo/simulados (no datos reales de producción). Antes de publicar conviene reemplazarlas por capturas del entorno real si se quiere mostrar contenido real.

## 5. Excepciones y decisiones

- Los dos botones de acceso usan la ruta existente `/acceso/crear`: el flujo de `rol.js` ofrece «Soy cliente» y «Soy artesano», pero no admite preselección por query, así que no se inventó una.
- Mejora progresiva: ambos paneles se crean visibles y solo con JavaScript se oculta el inactivo. Sin JS se muestran apilados, con sus títulos y CTA; el marcado de referencia del documento daba el segundo panel con `hidden`, pero esa variante dejaría su contenido inaccesible sin JS.
- Se omitieron contacto y enlaces legales porque el documento los condiciona a datos/rutas que no existen.
- S4 no incluye WhatsApp; S8 sí lo menciona en una respuesta literal del documento.
- El único hexadecimal nuevo en el CSS es `#0000` / `#000` dentro de `mask: radial-gradient(...)`, con el mismo patrón que ya usaba la tarjeta #6914: es transparencia de máscara, no un color de interfaz.
- La auditoría de costura usa el archivo existente, no uno nuevo; se amplió para revisar también las `summary` de la FAQ.
- T0 y T11 quedaron documentados al final; el resto de tareas se ejecutó en orden. El documento adjunto `docs/Front_2/cambios1.md` se dejó sin seguimiento en Git porque es un entregable del usuario.

## 6. Para probar en el navegador

No se hizo comprobación visual: lo siguiente queda pendiente de prueba en pantalla.

- Anchos de 360, 390, 720, 900, 1021, 1280, 1440 y 1920 px, arrastrando el ancho de forma continua, sin scroll horizontal; temas claro, oscuro y automático.
- Barra fija: las anclas no tapan títulos; «Iniciar sesión» y «Crear cuenta» llevan a las rutas existentes; en menos de 720 px no hay anclas ni menú hamburguesa.
- Hero: la tarjeta #6914 recorre las 4 fases cada 3 s, se pausa con la pestaña oculta y se queda en Fase 2 con `prefers-reduced-motion`; la mini tarjeta aparece solo desde 720 px y no se anima.
- Pestañas: ratón, flechas, `Home`/`End`, y con JavaScript desactivado (ambos paneles visibles y apilados); las anclas `#para-talleres` y `#para-clientes` abren su panel.
- FAQ: abrir y cerrar con teclado; solo una abierta si el navegador soporta `name="faq"`; chevron y foco visibles.
- Costura: pegar `docs/auditar-costura.js` en la consola de la introducción. Esperado: «Sin choques con texto» con margen de 16 px.
- Imágenes y visuales: ninguno roto, sin saltos de diseño al cargar las futuras capturas; contraste ≥ 4.5:1 en claro, oscuro y automático; botones de al menos 44 px y textos de al menos 12 px.

## 7. Pendientes para el equipo

- Definir precio o modelo de cobro para talleres antes de publicar cualquier pregunta al respecto.
- Entregar WhatsApp y correo de contacto, o confirmar que no se publicarán.
- Revisar si las capturas de escritorio (datos simulados) deben sustituirse por capturas del entorno real antes de publicar.
- Confirmar que las cifras del informe siguen vigentes.
- Crear las rutas de Términos y Aviso de privacidad si se quieren enlazar desde el pie.
