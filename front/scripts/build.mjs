// Prepara dist/ para Vercel: solo archivos públicos y configuración inyectada desde variables de entorno.
// Nunca escriba service_role ni llaves de servidor: la anon key y la llave de Google son públicas por diseño.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { calcularVersion, rutasInterfaz } from "./version-cache.mjs";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const dist = join(raiz, "dist");
const entorno = process.env;

/** @param {string} mensaje */
function fallar(mensaje) {
  console.error(`build: ${mensaje}`);
  process.exit(1);
}

/**
 * @param {string} nombre
 * @param {boolean} porDefecto
 * @returns {boolean}
 */
function bandera(nombre, porDefecto) {
  const valor = (entorno[nombre] ?? "").trim().toLowerCase();
  if (valor === "") return porDefecto;
  if (["true", "1", "si", "sí"].includes(valor)) return true;
  if (["false", "0", "no"].includes(valor)) return false;
  fallar(`${nombre} debe ser true o false`);
  return porDefecto;
}

if (entorno.SUPABASE_SERVICE_ROLE_KEY || entorno.SUPABASE_SERVICE_KEY) {
  fallar("Nunca pongas la service_role de Supabase en Vercel: solo la anon key puede ir al navegador.");
}

const simulada = bandera("USAR_API_SIMULADA", true);
const supabaseUrl = (entorno.SUPABASE_URL ?? "").trim();
const anonKey = (entorno.SUPABASE_ANON_KEY ?? "").trim();

if (!simulada) {
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(supabaseUrl)) {
    fallar("SUPABASE_URL debe ser https://<ref>.supabase.co (sin la barra final es suficiente).");
  }
  if (anonKey.length < 40 || /service_role/i.test(anonKey)) {
    fallar("SUPABASE_ANON_KEY no válida: usa la anon/publishable key, nunca la service_role.");
  }
}

const proveedorMapa = (entorno.PROVEEDOR_MAPA ?? "osm").trim().toLowerCase();
if (!["osm", "google"].includes(proveedorMapa)) fallar("PROVEEDOR_MAPA solo admite osm o google.");
const googleKey = (entorno.GOOGLE_MAPS_API_KEY ?? "").trim();
if (proveedorMapa === "google" && googleKey === "") {
  fallar("PROVEEDOR_MAPA=google necesita GOOGLE_MAPS_API_KEY restringida por dominio.");
}
const googleMapId = (entorno.GOOGLE_MAPS_MAP_ID ?? "DEMO_MAP_ID").trim() || "DEMO_MAP_ID";

const urlsFinal = supabaseUrl || "https://REEMPLAZAR.supabase.co";
const claveFinal = anonKey || "REEMPLAZAR";

/** @param {string} ruta */
function copiarArchivo(ruta) {
  const origen = join(raiz, ruta);
  if (!existsSync(origen)) return;
  const destino = join(dist, ruta);
  mkdirSync(dirname(destino), { recursive: true });
  cpSync(origen, destino);
}

/**
 * @param {string} carpeta
 * @param {(rutaRelativa: string) => boolean} incluir
 */
function copiarCarpeta(carpeta, incluir) {
  const origen = join(raiz, carpeta);
  if (!existsSync(origen)) return;
  /** @param {string} rel */
  const recorrer = (rel) => {
    const actual = join(origen, rel);
    const destino = join(dist, carpeta, rel);
    if (statSync(actual).isDirectory()) {
      for (const nombre of readdirSync(actual)) recorrer(rel === "" ? nombre : join(rel, nombre));
      return;
    }
    const relativa = rel.split(sep).join("/");
    if (!incluir(relativa)) return;
    mkdirSync(dirname(destino), { recursive: true });
    cpSync(actual, destino);
  };
  recorrer("");
}

for (const ruta of ["front/js/vendor/supabase.js", "front/js/vendor/leaflet.js", "front/js/vendor/leaflet.css", "front/js/vendor/qrcode.js"]) {
  if (!existsSync(join(raiz, ruta))) fallar(`falta ${ruta}; ejecuta npm ci antes de npm run build.`);
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

// Raíz: los archivos que el service worker cachea se derivan de INTERFAZ para que cualquier
// icono nuevo (favicon, apple-touch-icon, etc.) se publique también en dist/.
const archivosRaiz = [...new Set([...rutasInterfaz().filter((ruta) => !ruta.includes("/")), "sw.js", "404.html"])];
for (const ruta of archivosRaiz) copiarArchivo(ruta);

// front/: se publican css, js (incluido vendor), fuentes, íconos y hojas sueltas; no tests ni scripts de build.
copiarCarpeta("front", (ruta) => {
  if (ruta.startsWith("tests/") || ruta.startsWith("scripts/")) return false;
  return !/\.(map|md)$/i.test(ruta);
});

// apis/: el navegador solo necesita módulos .js; los README y ejemplos se quedan fuera.
copiarCarpeta("apis", (ruta) => ruta.endsWith(".js"));

mkdirSync(join(dist, "apis"), { recursive: true });
writeFileSync(
  join(dist, "apis", "config.js"),
  `// Generado por npm run build. No editar a mano.\n` +
    `export const SUPABASE_URL = ${JSON.stringify(urlsFinal)};\n` +
    `export const SUPABASE_ANON_KEY = ${JSON.stringify(claveFinal)};\n` +
    `export const USAR_API_SIMULADA = ${simulada};\n`,
);
writeFileSync(
  join(dist, "apis", "config-mapa.js"),
  `// Generado por npm run build. La llave de Google va restringida por dominio en Google Cloud Console.\n` +
    `export const PROVEEDOR_MAPA = ${JSON.stringify(proveedorMapa)};\n` +
    `export const GOOGLE_MAPS_API_KEY = ${JSON.stringify(googleKey)};\n` +
    `export const GOOGLE_MAPS_MAP_ID = ${JSON.stringify(googleMapId)};\n\n` +
    `/** @returns {boolean} true si la app debe usar Google Maps. */\n` +
    `export function usaGoogleMaps() {\n` +
    `  return PROVEEDOR_MAPA === "google" && GOOGLE_MAPS_API_KEY.trim() !== "";\n` +
    `}\n`,
);

// La versión del caché debe calcularse sobre los archivos ya generados: si cambia una variable, cambia el SW.
const rutaSW = join(dist, "sw.js");
const configuracionGenerada = ["apis/config.js", "apis/config-mapa.js"].map((ruta) => readFileSync(join(dist, ruta)));
const version = calcularVersion(dist, join(raiz, "package-lock.json"), configuracionGenerada);
const textoSW = readFileSync(rutaSW, "utf8").replace(/const CACHE_VERSION = "[^"]*";/, `const CACHE_VERSION = "${version}";`);
writeFileSync(rutaSW, textoSW);

console.log(`build: dist/ listo (${simulada ? "modo simulado" : "backend real"}, mapa ${proveedorMapa}, SW ${version}).`);
