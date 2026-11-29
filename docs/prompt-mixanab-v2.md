Actúa como arquitecto de software y diseñador UI/UX de MiXanab. Tu trabajo es **continuar y cerrar la PWA existente**, no rediseñarla desde cero ni cambiar su stack. Entrega primero un plan por fases y espera mi aprobación antes de implementar.

> Este prompt cubre producto, arquitectura, contratos y entrega. La auditoría de seguridad se hace por separado y no se incluye aquí.

### 1. CONTEXTO Y ALCANCE REAL

- **Proyecto:** MiXanab ("No lo tires, restáuralo."). Una sola PWA para clientes, artesanos y administración en Mérida, Yucatán. **No existen `apps/web` ni `apps/mobile`**: no hay app nativa ni backend Node propio.
- **Dominio:** mapa de talleres, solicitudes con fotos, cotización y chat, presupuesto, seguimiento en 4 fases con foto de avance, entrega con PIN/QR y calificación. No hay pasarela de pago: se paga al recoger.
- **Fuentes de verdad:** `docs/requisitos.md` (CU-01 a CU-08), `docs/diseno.md`, `docs/contrato-api.md` y `docs/decisiones/0001-arquitectura.md`. Si algo contradice estos archivos, prevalecen ellos.
- **Estado actual:** el backend de los 8 CU está implementado en migraciones `0001` a `0023`; el frontend tiene las rutas y pantallas, pero corre con `USAR_API_SIMULADA = true`. La integración real con Supabase y la regresión de punta a punta están pendientes.
- **Equipo:** Angel (backend y migraciones), Milton (acceso, artesano y admin), Abraham (cliente y componente de chat), José (pruebas RLS y Postman). Respeta esos dueños al proponer cambios.

**Roles y pantallas de la PWA:**

| Rol | Qué hace en la app |
|---|---|
| `client` | Mapa y perfiles de talleres, solicitudes con fotos (máx. 5 activas, cancelables solo en `open`/`quoted`), chat, presupuesto, seguimiento, entrega con PIN/QR y calificación. |
| `craftsman` | Perfil y fotos del taller, horarios y servicios, solicitudes, chat, envío de presupuesto, avance de fases con foto, verificación de entrega, estadísticas y reseñas de su taller. |
| `admin` | Panel interno: usuarios, talleres, reseñas, solicitudes y pedidos en solo lectura, y bitácora. No lee chats ni fotos privadas. |

---

### 2. ARQUITECTURA VIGENTE (OBLIGATORIO)

- **Stack real:** HTML5 + CSS3 + JavaScript ES6+ con módulos ES. Sin framework, sin bundler, sin TypeScript, sin Redis, sin Docker en producción y sin CI.
- **Estructura:**
  - `index.html`, `sw.js`, `manifest.webmanifest`.
  - `front/js/app.js`, `router.js` (router por hash), `features/<modulo>/` (`auth`, `map`, `requests`, `chat`, `quotes`, `orders`, `workshop`, `admin`), `ui/` (`dom.js`, `layout.js`, `tema.js`, `vista.js`, `estados.js`, `mensajes.js`, `foto.js`, `qr.js`, `aviso-flotante.js`, …), `lib/` y `tests/unit/`.
  - `front/css/` con `tokens.css`, `components.css`, `layout.css` y una hoja por pantalla; `front/fonts/` y `front/icons/`.
  - `apis/config.js` y `apis/supabaseClient.js`; `apis/api-inicio-sesion/` para CU-01 y `apis/api-mixanab/<modulo>/` para el resto, con `api.js`, `api.mock.js`, `index.js`, `validar.js` y `routes.js`.
  - `back/supabase/migrations/*.sql`, `back/supabase/seed.sql`, `back/tests/rls/` y `docs/operacion/`.
- **Supabase:** Auth (Google + OTP por correo, sin contraseñas), PostgreSQL con RLS, Storage y Realtime. Toda la lógica sensible vive en funciones `security definer`; el esquema `private` agrupa helpers y el PIN. Sin servidor propio.
- **Contrato:** las pantallas importan `api` desde `front/js/features/<modulo>/index.js`; ese módulo elige real o simulado según `USAR_API_SIMULADA`. Nombres en `snake_case`, fechas ISO y montos en MXN como número. Cada cambio al contrato se actualiza en `docs/contrato-api.md` en el mismo commit.
- **Datos simulados:** `apis/api-mixanab/requests/simulacion.js` comparte estado entre solicitudes, chat, presupuestos y pedidos; expone `reiniciarSimulacion()`, `fijarSesionSimulada()` y fijadores de taller/datos solo para pruebas.
- **PWA:** `sw.js` cachea solo la interfaz y usa `CACHE_VERSION` calculada por `front/scripts/version-cache.mjs` (`npm run cache:version`). No cachea Supabase, tiles ni fotos.
- **Rendimiento:** objetivo < 2 s con 3G/4G; fuentes locales, precarga de lo esencial y medición con Lighthouse/DevTools.

---

### 3. REGLAS DE NEGOCIO Y CALIDAD

- El rol se elige una sola vez; `admin` no se elige ni se asigna desde la app. Sin contraseñas.
- Solicitudes: máximo 5 activas; cancelación solo en `open` o `quoted`.
- Pedidos: fases 1 a 4, una a la vez, con corrección confirmada (A1 de CU-05) y foto obligatoria en cada avance.
- Entrega: PIN de 6 dígitos y QR; el PIN se muestra solo cuando el pedido está listo; un PIN incorrecto devuelve resultado (intentos restantes y bloqueo), no excepción.
- Reseñas: una por pedido entregado, solo del cliente, sin edición.
- Chat: texto con `textContent`, nunca HTML; máximo 2000 caracteres; solo los participantes.
- Fotos: jpeg, png o webp de hasta 5 MB; avatares y fotos privadas se muestran con URLs firmadas.
- Límites de `0020` que la interfaz debe explicar con mensajes claros: 30 mensajes/minuto, 10 presupuestos/hora por solicitud, 10 borradores por cliente, 6 fotos por solicitud, 12 por taller y 40 por pedido (`rate_limited`, `limit_reached`).
- No construir: pago en la app, fotos en el chat, eliminar usuarios, editar reseñas ni cancelar un pedido ya aceptado.
- Sin código de relleno ni `TODO` en flujos críticos; cubre pérdida de red, doble clic, respuestas vacías y sesión expirada.

---

### 4. DISEÑO UI/UX

- Sigue la Paleta C de `docs/diseno.md`: acento `#C2410C`, apoyo `#1F3A5F`, fondo `#F7F7F8`, superficie `#FFFFFF`, borde `#E4E4E7`, texto `#18181B`, secundario `#52525B`, tenue `#71717A` y modo oscuro en `front/css/tokens.css`. Inter local para todo; Poppins solo si el diseño lo pide.
- Mobile-first, español, modo oscuro ya implementado (Automático/Claro/Oscuro guardado en el dispositivo), vista de escritorio desde 1024 px y objetivo táctil mínimo de 44 × 44 px.
- Evita look de IA: un solo acento por pantalla, tarjetas con borde de 1 px y sin sombra flotante, sin degradados neón ni tarjetas repetidas sin jerarquía; usa divisorias, contraste tonal y tipografía con intención.
- Microinteracciones secas (`cubic-bezier(0.22, 1, 0.36, 1)`), feedback inmediato, skeletons con la geometría real, estados vacíos accionables y microcopy humano.
- `font-variant-numeric: tabular-nums` para precios, calificaciones, contadores, PIN y temporizadores.

---

### 5. METODOLOGÍA POR FASES

No escribas implementación todavía. Trabaja en este orden y espera aprobación al final de cada fase:

1. **Fase 1:** propón la estructura exacta de archivos a crear o modificar dentro de `front/`, `apis/`, `back/` y `docs/`, indicando qué casos de uso cubre y qué contrato consume. Incluye la lista de rutas y componentes reutilizables.
2. **Fase 2:** propón el orden de integración: pasar de `USAR_API_SIMULADA = true` a `false`, verificar cada `api.js` contra `docs/contrato-api.md` y recorrer los flujos de cliente, artesano y admin con datos reales.
3. **Fase 3:** propón el plan de regresión (`npm run lint`, `npm test`, `npm run test:rls`), la actualización de `docs/frontend/` y el chequeo PWA/rendimiento antes de despliegue.

Comienza con la **Fase 1** sin generar código de relleno ni omitir archivos clave.
