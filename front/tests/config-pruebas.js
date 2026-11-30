// Configuración fija de las pruebas unitarias: siempre en modo simulado.
// jest.config.js mapea aquí `apis/config.js` (ver `moduleNameMapper`) para que las pruebas no dependan
// de los valores locales del archivo (URL y llaves reales del backend). En `npm run build` la configuración
// real se inyecta desde las variables de entorno.
export const SUPABASE_URL = "https://REEMPLAZAR.supabase.co";
export const SUPABASE_ANON_KEY = "REEMPLAZAR";
export const USAR_API_SIMULADA = true;
