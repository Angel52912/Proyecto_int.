# Despliegue en Vercel

La PWA es estática: Vercel solo publica `dist/`, generado por `npm run build`. El repositorio
no se sirve tal cual: `back/`, `docs/`, pruebas y archivos `.env.*` quedan fuera del sitio.

## 1. Crear el proyecto

1. Entrar a <https://vercel.com> e iniciar sesión con GitHub (dar acceso solo a `Angel52912/Proyecto_int.`).
2. **Add New → Project** → importar ese repositorio.
3. Configuración del import:
   - **Project Name:** `mixanab`.
   - **Framework Preset:** **Other**.
   - **Root Directory:** `./` (la raíz, no `front/`).
   - **Install Command:** `npm ci`.
   - **Build Command:** `npm run build`.
   - **Output Directory:** `dist`.
   - **Node.js Version:** 20.x.
4. No desplegar aún: primero las variables de entorno.

`vercel.json` ya trae esos mismos valores, los headers de seguridad y el `404.html`.

## 2. Variables de entorno

En **Settings → Environment Variables**, para **Preview** y **Production**:

| Variable | Valor | Nota |
|---|---|---|
| `SUPABASE_URL` | `https://<ref>.supabase.co` | Del proyecto de Supabase que corresponda al entorno. |
| `SUPABASE_ANON_KEY` | anon/publishable key | Es pública; **nunca** la `service_role`. |
| `USAR_API_SIMULADA` | `false` | En preview/producción se usa el backend real. |
| `PROVEEDOR_MAPA` | `osm` | `google` solo si hay llave restringida por dominio. |
| `GOOGLE_MAPS_API_KEY` | vacía por ahora | Si se usa `google`, restringir por HTTP referrer. |
| `GOOGLE_MAPS_MAP_ID` | `DEMO_MAP_ID` | Production: crear un Map ID propio. |

El build falla a propósito si detecta `SUPABASE_SERVICE_ROLE_KEY` o `SUPABASE_SERVICE_KEY`,
si `SUPABASE_URL` no es HTTPS de Supabase, o si `PROVEEDOR_MAPA=google` sin llave.

Los archivos `.env.test` y `.env.test-app` del proyecto de pruebas de José son **locales**:
no se copian a Vercel ni se ponen como variables del proyecto.

## 3. Sesión local (sin tokens en el chat)

En la máquina de Angel, dentro del repositorio:

```powershell
npx vercel login
npx vercel link
```

Elegir scope y el proyecto `mixanab`. Con eso los comandos `npx vercel ...` usan la sesión
guardada. Si se usa un token, debe estar limitado **al proyecto** y guardado en un archivo
ignorado; nunca pegarlo en el chat ni en el repositorio.

## 4. Despliegue y verificación

```powershell
npx vercel          # preview
npx vercel --prod   # producción, solo después de validar el preview
```

Tras el preview:

1. Copiar la URL `https://mixanab-xxxx.vercel.app`.
2. En Supabase → **Authentication → URL Configuration**: *Site URL* = esa URL; en *Redirect URLs*
   agregarla y `https://mixanab-*.vercel.app/**`.
3. Activar el proveedor **Google** en Supabase Auth y autorizar en Google Cloud el callback
   `https://<ref-de-supabase>.supabase.co/auth/v1/callback`.
4. Verificar headers y contenido:

```powershell
curl -I https://mixanab-xxxx.vercel.app/
curl -I https://mixanab-xxxx.vercel.app/sw.js
curl -s https://mixanab-xxxx.vercel.app/apis/config.js
curl -I https://mixanab-xxxx.vercel.app/back/supabase/migrations
```

Esperado: CSP, `nosniff`, `DENY` y `Cache-Control` presentes; `/back/...` da 404;
`config.js` contiene la anon key y `USAR_API_SIMULADA = false`, nunca `service_role`.

## 5. Ataques sobre el preview

El preview es el lugar para probar CSP, headers, redirecciones y el flujo real de Google/PKCE.
Las pruebas de escritura de RLS (cruce de roles, PIN, fotos, Storage) se hacen antes en el
proyecto de pruebas con `npm run test:rls`, no contra este despliegue ni contra producción.
