Actúa como arquitecto de software y **Staff Product Designer** de MiXanab. Tu tarea es cerrar y pulir la PWA existente con una identidad artesanal propia, sin convertirla en un dashboard genérico y sin cambiar su arquitectura. Entrega un plan antes de tocar código y espera mi aprobación.

> Este prompt cubre diseño, frontend y experiencia de uso. La seguridad se revisa por separado; no la incluyas aquí.

### 1. REALIDAD DEL PRODUCTO

- MiXanab ("No lo tires, restáuralo.") es **una sola PWA** para clientes, artesanos y administración en Mérida, Yucatán. No hay `apps/web`, `apps/mobile`, React Native ni panel separado.
- Flujo: solicitud con fotos → cotización y chat → presupuesto aceptado → 4 fases con foto de avance → entrega con PIN/QR → calificación. El pago es al recoger; no hay pasarela.
- Diseño vigente: `docs/diseno.md`. Especificación: `docs/requisitos.md`. Contrato: `docs/contrato-api.md`. Arquitectura: `docs/decisiones/0001-arquitectura.md`.
- Stack: HTML + CSS + módulos ES, sin framework ni bundler; Supabase sin servidor propio; Leaflet + OpenStreetMap solo con sesión; service worker que solo cachea la interfaz.
- Estado: frontend completo en modo simulado (`USAR_API_SIMULADA = true`), pendiente de integración real, regresión y pulimiento visual final.

---

### 2. DIRECCIÓN DE ARTE (CERO ASPECTO "HECHO CON IA")

**Anti-patrones prohibidos**

- Nada de degradados morado-azul/neón ni colores fuera de la Paleta C de `docs/diseno.md`; el blanco y el negro solo en los roles que ese documento define.
- No encerrar cada dato en tarjetas con `box-shadow` flotante: usa superficies con borde de 1 px, divisorias y jerarquía espacial (es lo que ya hace `front/css/components.css`).
- No poner iconos decorativos genéricos junto a cada título; solo iconos funcionales que aceleren una acción (fase, aviso, entrega).

**Sistema de diseño real de MiXanab (Paleta C)**

| Uso | Token | Valor claro |
|---|---|---|
| Acento / acción principal | `--color-cuero` | `#C2410C` |
| Apoyo / avance e información | `--color-cenote` | `#1F3A5F` |
| Fondo | `--color-hueso` | `#F7F7F8` |
| Superficie | `--color-superficie` | `#FFFFFF` |
| Borde | `--color-borde` | `#E4E4E7` |
| Texto | `--color-espresso` | `#18181B` |
| Texto secundario | `--color-texto-suave` | `#52525B` |

- Inter local para todo: 20–22 en títulos, 15 en texto y campos, 12–13 en secundario; Poppins solo si `docs/diseno.md` lo autoriza. Archivos en `front/fonts/`.
- Modo oscuro ya implementado con los mismos tokens y otros valores; selector Automático/Claro/Oscuro guardado en `localStorage` y aplicado por `front/js/ui/tema.js` y `front/js/antes-de-pintar.js` sin parpadeo.
- Vista de escritorio desde 1024 px (`data-escritorio`) con barra lateral; móvil primero y controles de gran área táctil (mín. 44 × 44 px) para usar en el taller con una sola mano.
- `font-variant-numeric: tabular-nums` en precios MXN, calificaciones, contadores, PIN y temporizadores.

---

### 3. COMPONENTES Y MICROINTERACCIONES

- Reutiliza lo que ya existe en `front/js/ui/`: `dom.js`, `layout.js`, `estados.js`, `mensajes.js`, `foto.js`, `qr.js`, `iconos.js`, `aviso-flotante.js`, `tema.js`, `vista.js`, `validacion.js`. Separa primitivos de componentes de dominio (`features/chat`, `features/quotes`, `features/orders`, `features/workshop`, `features/map`).
- Transiciones rápidas y secas con `cubic-bezier(0.22, 1, 0.36, 1)`; nada de rebotes ni fades lentos.
- Feedback inmediato con `:active`, bloqueo de doble clic en aceptar presupuesto y verificar entrega, y UI optimista con rollback si falla la red.
- Skeletons que repliquen la geometría real de lista de talleres, chat y seguimiento de fases.
- Empty states accionables y microcopy humano: por ejemplo, *"Aún no tienes solicitudes. Sube las fotos de tus botas y un artesano te cotizará"* o *"El PIN no coincide; te quedan 3 intentos antes de que se bloquee 15 minutos"*.
- Todo el texto con `textContent`; ESLint prohíbe `innerHTML`, `outerHTML` e `insertAdjacentHTML`.
- Avisos de conexión, campana de notificaciones y errores del contrato traducidos en `front/js/ui/mensajes.js` (`invalid_code`, `auth_failed`, `rate_limited`, `limit_reached`, etc.).

---

### 4. REGLAS FUNCIONALES QUE EL DISEÑO DEBE RESPETAR

- Sin contraseñas: Google o código de 6 dígitos por correo. El rol se elige una sola vez; `admin` se crea fuera de la app.
- Solicitudes: máximo 5 activas; cancelación solo en `open` o `quoted`.
- Pedido: 4 fases secuenciales con corrección confirmada y foto obligatoria; PIN y QR visibles solo cuando está listo.
- Reseña: una por pedido entregado, sin edición. Chat: solo texto (2000 caracteres) entre los participantes.
- Fotos: jpeg, png o webp de hasta 5 MB; las privadas se muestran con URLs firmadas.
- No diseñes pantallas para pago en la app, fotos en el chat, eliminar usuarios ni cancelar pedidos aceptados.

---

### 5. CALIDAD Y ENTREGA

- PWA: íconos 192/512, `manifest.webmanifest`, service worker con `CACHE_VERSION` actualizado mediante `npm run cache:version`. El service worker nunca guarda Supabase, tiles ni fotos.
- Rendimiento < 2 s con 3G/4G; probar en móvil, tableta y escritorio con Chrome DevTools y Lighthouse.
- `npm run lint` y `npm test` antes de cada entrega; las pruebas nuevas de pantallas y flujo viven en `front/tests/unit/`.
- Commits pequeños en español, rama por caso de uso; `git add` por nombre, nunca `git add -A`.
- No aplicar migraciones ni `db push` sin confirmación; no editar migraciones ya aplicadas.

Trabaja por fases: primero propón el plan de cambios de diseño y los componentes a tocar, y espera aprobación antes de implementar. Comienza con ese plan.
