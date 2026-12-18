# Inventario de la introducción (T0)

Rama de trabajo: `feat/intro-estilo-producto`, creada desde `fix/seguimiento-fondo`. Sin `push`.

## Archivos y piezas localizadas

| Pieza | Ubicación |
| --- | --- |
| Pantalla de introducción | `front/js/features/auth/pages/introduccion.js` (`renderIntroduccion`) |
| Estilos de la introducción | `front/css/introduccion.css` |
| Rutas públicas | `front/js/features/auth/routes.js`: `/` y `/inicio` renderizan la introducción sin sesión |
| Barra fija | `crearBarra()` en `introduccion.js`; antes: marca + `Iniciar sesión` + `Crear cuenta` |
| Tarjeta #6914 y sus fases | `crearTarjetaPedido()` y `animarTarjetaPedido()` en `introduccion.js`; nombres de fase desde `front/js/features/orders/fases.js` |
| Accesos | `RUTA_ACCESO = "/acceso"` y `RUTA_CREAR = "/acceso/crear"` en `introduccion.js`; construidos con `enlace()` de `front/js/ui/dom.js` |
| Flujo de rol | `front/js/features/auth/pages/rol.js`: opciones «Soy cliente» (`client`) y «Soy artesano» (`craftsman`). No hay preselección de rol por query ni parámetro |
| Llegada desde el acceso | `front/js/features/auth/pages/bienvenida.js`: enlace «Conoce cómo funciona MiXanab» hacia `/` |
| Decoración de costura | `front/js/ui/costura.js` (`crearCostura`), clases `.costura--escritorio` y `.costura--movil`; grano en `.intro__grano` |
| Aparición al hacer scroll | `animarApariciones()` en `introduccion.js`, con `IntersectionObserver` y clases `.intro-revelar` / `.intro-revelado` |
| Tokens y tipografías | `front/css/tokens.css`: tokens de color, espacio, borde, sombra; Fraunces para titulares e Inter para el resto |
| Capturas animadas previas | Commit `fbbc5cb`: marcos de celular construidos en el DOM (`crearMockup`, `crearVistaMapa`, `crearVistaChat`, `crearVistaTablero`, `crearVistaFases`) |
| Auditoría de costura | `docs/auditar-costura.js` (ya existía; usa `.costura` y margen de 16 px) |

## Secciones realmente existentes antes del rediseño

En orden: barra fija → hero (eyebrow, titular, texto, botón «Registrar mi taller», enlace suelto «Crea tu cuenta de cliente», tarjeta #6914) → «Lo que pasa hoy» (4 cifras + fuente) → «Por qué MiXanab» (3 tarjetas) → «Qué te damos» (6 tarjetas) → testimonio → «Cómo empiezas» (3 pasos) → cierre con un botón → pie de una línea.

## Diferencias con la sección 3 del documento

- La sección 3 daba «Por qué MiXanab» como condicional («si ya se aplicó»): ya existía con sus 3 tarjetas, por lo que se conservó y solo se movió.
- La sección 3 no mencionaba las capturas animadas del commit `fbbc5cb`: existían en el código y se reutilizaron como visuales de las filas de audiencia.
- No existen `front/assets/intro/` ni capturas reales en WebP/AVIF; por ahora no hay elementos `<img>` en la introducción.
- No existen rutas de «Términos y condiciones» ni «Aviso de privacidad», ni datos de WhatsApp o correo de contacto.
- El flujo de rol no permite preseleccionar cliente/artesano desde la introducción: ambos botones de la landing usan `/acceso/crear`.
