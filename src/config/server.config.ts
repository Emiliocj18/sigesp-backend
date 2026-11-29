// Lectura y validacion de variables de infraestructura.
// Los parsers lanzan Error con mensaje claro; validateEnv los reutiliza
// para fallar al arranque en lugar de aceptar valores invalidos.

export const DEFAULT_PORT = 3000;
export const DEFAULT_COOKIE_PATH = '/auth';

export type SameSiteOption = 'lax' | 'none' | 'strict';

export function parsePort(raw: unknown): number {
  if (raw === undefined || raw === '') {
    return DEFAULT_PORT;
  }

  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    throw new Error('PORT debe ser un entero entre 1 y 65535.');
  }

  return value;
}

// false = sin proxy delante; n = confiar en n saltos de proxy.
export function parseTrustProxy(raw: unknown): boolean | number {
  if (raw === undefined || raw === '' || raw === false || raw === 'false' || raw === '0') {
    return false;
  }

  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 10) {
    throw new Error('TRUST_PROXY debe ser false o un entero entre 1 y 10.');
  }

  return value;
}

export function parseSameSite(raw: unknown): SameSiteOption {
  if (raw === undefined || raw === '') {
    return 'lax';
  }

  const value = String(raw).trim().toLowerCase();
  if (value !== 'lax' && value !== 'none' && value !== 'strict') {
    throw new Error('COOKIE_SAMESITE debe ser lax, none o strict.');
  }

  return value;
}

export function parseBoolean(raw: unknown, key: string, fallback: boolean): boolean {
  if (raw === undefined || raw === '') {
    return fallback;
  }
  if (raw === true || raw === 'true') {
    return true;
  }
  if (raw === false || raw === 'false') {
    return false;
  }

  throw new Error(`${key} debe ser true o false.`);
}

export function parseCookiePath(raw: unknown): string {
  if (raw === undefined || raw === '') {
    return DEFAULT_COOKIE_PATH;
  }

  const value = String(raw).trim();
  if (!value.startsWith('/')) {
    throw new Error("COOKIE_PATH debe empezar con '/'.");
  }

  return value;
}

export function parseCookieDomain(raw: unknown): string | undefined {
  if (raw === undefined || raw === '') {
    return undefined;
  }

  const value = String(raw).trim();
  if (value.includes('://') || value.includes('/')) {
    throw new Error('COOKIE_DOMAIN debe ser un dominio sin protocolo ni ruta.');
  }

  return value;
}
