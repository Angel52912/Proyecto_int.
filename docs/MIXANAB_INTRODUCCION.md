# MiXanab: introducción persuasiva (solo frontend)

## 0. Reglas
- **No toques el backend** (endpoints, auth, modelos, env). Solo frontend. Si algo requiere salir del front, detente y avísame.
- Alcance: **únicamente la introducción**. No cambies otras pantallas.
- **Crear cuenta** e **Iniciar sesión** siguen siendo páginas separadas, como existen hoy. La introducción solo enlaza a ellas. No lleva formularios, código de verificación, rol, encuesta ni perfil.
- Reutiliza los estilos de la pantalla de acceso (tokens café + naranja, fuentes alojadas en el proyecto, borde punteado tipo talón, grano solo en escritorio). No los dupliques.
- Traduce el prototipo HTML (`MIXANAB_INTRO_PREVIA.html`) al stack del proyecto; no copies su código literal.
- Con sesión activa no se muestra la introducción: va directo al producto (lógica existente).

## 1. Barra superior fija
- `position: sticky; top: 0` (o `fixed`), siempre visible mientras se hace scroll, por encima del contenido (z-index alto) y con fondo semitransparente del color de la página.
- Contenido: logotipo "MiXanab" a la izquierda; a la derecha **"Iniciar sesión"** (botón con borde) y **"Crear cuenta"** (botón sólido naranja).
- Al pulsar, navegan a la página correspondiente (rutas existentes), en cualquier punto del scroll.
- No repetir "Iniciar sesión" en ningún otro lugar de la introducción (ni recuadro grande ni enlace en el cuerpo).
- Móvil: misma barra, botones compactos (alto 40 px), safe areas respetadas.

## 2. Estructura y textos exactos
1. **Hero** (escritorio ≥ 900 px: dos columnas, texto | tarjeta del pedido; móvil: apiladas).
   - Eyebrow: "Para talabarteros y talleres de calzado · Mérida"
   - H1 (Fraunces 800): "Que te encuentren los clientes que hoy *pasan de largo.*" (cursiva y naranja en la segunda parte)
   - Lead: "MiXanab pone tu taller en el mapa, te manda solicitudes con fotos y te deja llevar cada pedido por fases. Con tu celular basta."
   - Botón principal: "Registrar mi taller" → página Crear cuenta.
   - Enlace: "¿Vienes a reparar algo? Crea tu cuenta de cliente" → página Crear cuenta.
   - Columna derecha: **tarjeta del pedido** (ver sección 3).
2. **"Lo que pasa hoy"** → título: "Tus clientes sí te buscan. Pero no te encuentran." Cuatro tarjetas con borde cosido:
   - **80%** de los jóvenes busca primero en internet cuando algo se les rompe.
   - **70%** se rinde y compra nuevo si no encuentra un taller cerca.
   - **92%** prefiere reparar antes que tirar. La demanda ya existe.
   - **45%** es lo que han caído hasta los ingresos netos de talleres tradicionales en la última década.
   - Fuente (texto pequeño): "Investigación del equipo MiXanab en Mérida; el 65% de los comercios de servicios no usa herramientas digitales (ENDUTIH)."
3. **"Qué te damos"** → título: "Todo lo que necesitas para recibir más trabajo". Seis tarjetas:
   - Sal en el mapa: tu taller con dirección, horario, fotos y servicios, donde la gente ya busca.
   - Cotiza desde el celular: recibe fotos del daño y responde con presupuesto, sin que el cliente tenga que ir a preguntar.
   - Catálogo con precios base: tus servicios a la vista, siempre actualizados por ti.
   - WhatsApp directo: el cliente te escribe con un toque, con el folio ya cargado.
   - Ordena por fases: solicitudes, en proceso y listos para entregar. Adiós a la libreta.
   - Gana confianza: reseñas y fotos de tus trabajos para que te elijan a ti.
   - Cierre (texto): "Hecho para celulares sencillos y poco internet. No necesitas saber de tecnología."
4. **Testimonio**: "Si usted estuviera en internet, *tendría fila de gente aquí afuera.*" + línea: "Lo que le dicen los clientes jóvenes a un reparador que entrevistamos."
5. **"Cómo empiezas"** → "Tres pasos y tu taller ya está visible": 1 Crea tu cuenta · 2 Arma tu taller · 3 Recibe y entrega (el cliente paga al recoger).
6. **Cierre**: "Tu oficio tiene clientes. Ayúdalos a encontrarte." + botón "Registrar mi taller". Pie: logotipo y "No lo tires, restáurala."
- No agregues precios, planes ni promesas que la app no cumpla hoy. Si alguna comodidad (reseñas, seguimiento por fases, WhatsApp) aún no está implementada, avísame antes de publicarla.

## 3. Tarjeta del pedido (hero, derecha)
- Estilo talón: muesca superior, ojal y borde punteado.
- Contenido: etiqueta "PEDIDO #6914", título "Botas de cuero", insignia "Fase N de 4", barra de 4 segmentos y lista de las 4 fases: Inspección · Desinfección / pretratamiento · Limpieza / reparación · Secado / detallado. Texto inferior fijo: "El taller sube una foto en cada cambio de fase."
- **Animación en bucle**: cada ~3 s avanza una fase (1 → 4 → 1). La insignia cambia con fade; los segmentos se llenan hasta la fase actual; la fase actual se resalta en naranja y las anteriores muestran check. Al reiniciar, todo se vacía suavemente.
- Solo CSS/JS mínimo, sin librerías. Pausar si la pestaña no está visible y limpiar el temporizador al desmontar.
- `prefers-reduced-motion`: sin ciclo, estática en Fase 2.
- Decorativa: `aria-hidden="true"`, sin `aria-live`.

## 4. Diseño
- Mismo sistema de la pantalla de acceso: Fraunces 800 en titulares, Inter en el resto, tarjetas con borde cosido, grano solo escritorio.
- **Motivo de costura**: curvas punteadas (puntada corrida) y hileras de punto de cruz con espaciado parejo que sigan un trazo. Sin "x" ni rayitas sueltas. Naranja con baja opacidad (15-35 %), `aria-hidden`, `pointer-events: none`, sin animación.
- Móvil primero; sin scroll horizontal; botones de 48-50 px; contraste ≥ 4.5:1.
- Animaciones de una sola vez: H1 sube, secciones aparecen al hacer scroll (IntersectionObserver). `prefers-reduced-motion`: todo sin animación.

## 5. Revisión final
- Probar en 360, 390, 768, 1024 y 1440 px.
- Verificar: barra fija en todo el scroll, ambos botones llevan a su página, un solo punto de "Iniciar sesión", sin textos tapados por el motivo de costura y ningún archivo de backend modificado.
