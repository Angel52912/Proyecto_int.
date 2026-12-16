# Correcciones mapa / UI (2026-12-16)

Registro breve de los ajustes hechos en la rama `fix/mapa-sidebar-responsive` (frontend).

## Mapa (móvil)
- La lámina inferior del mapa puede subirse hasta cerca del tope para ver varios talleres.
- Al tocar una ficha en la lista, la vista de la lista/lámina ya no salta al inicio.
- La selección desde la lista y la actualización del mapa se trataron como procesos independientes: tocar ficha solo marca la selección y centra/marca el pin en el mapa; no reconstruye la tarjeta/lámina.
- Al tocar un pin del mapa sí se actualiza la tarjeta seleccionada.

## Mapa (escritorio / 720px+)
- El corte de escritorio se bajó a `720px` (`front/js/ui/escritorio.js`, `CONSULTA_ESCRITORIO`).
- La barra lateral de navegación se hizo compacta entre **720–1020px**: solo iconos (sin etiquetas visibles), marca oculta en ese rango y ancho reducido para dejar más espacio al contenido/mapa. Arriba de 1020px conserva iconos + nombres.
- El panel lateral del mapa quedó con comportamiento simple de **abrir/cerrar** (ancho fijo), sin arrastre.
- Se mantiene un solo botón (asa existente) para abrir/cerrar el panel; ahora es visible como botón circular con flecha y etiqueta accesible (`Mostrar/Ocultar lista de talleres`).

## Ajustes / sesión
- En Mi perfil y Mi taller se quitó el botón de cerrar sesión duplicado de la cabecera móvil.
- Queda solo la opción “Cerrar sesión” en la sección de ajustes/sesión.

## Verificación
- `npm run lint` OK.
- Pruebas unitarias relacionadas y suite completa pasaron durante los cambios (`npm test -- --runInBand`).

## Archivos principales
- `front/js/features/map/pages/mapa.js`
- `front/css/mapa.css`
- `front/css/escritorio.css`
- `front/css/layout.css`
- `front/js/ui/escritorio.js`
- `front/js/features/auth/pages/perfil-cliente.js`
- `front/js/features/workshop/pages/mi-taller.js`
- `front/css/perfil-cliente.css`
- `front/tests/unit/mapa-layout-escritorio.test.js`
- `front/tests/unit/cerrar-sesion-unificado.test.js`
- `sw.js` (CACHE_VERSION)
