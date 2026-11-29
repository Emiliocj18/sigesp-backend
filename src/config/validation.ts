import {
  parseBoolean,
  parseCookieDomain,
  parseCookiePath,
  parsePort,
  parseSameSite,
  parseTrustProxy,
} from './server.config';

// Valida variables críticas de seguridad al arranque de la aplicación.
// Lanza un error si JWT_SECRET / JWT_REFRESH_SECRET faltan, son el placeholder
// de ejemplo o son demasiado cortos. Esto cumple la mitigación A6.
export function validateEnv(config: Record<string, unknown>) {
  const errors: string[] = [];

  const jwtSecret = config['JWT_SECRET'];
  if (!jwtSecret || typeof jwtSecret !== 'string' || jwtSecret.length < 16) {
    errors.push('JWT_SECRET debe definirse y tener al menos 16 caracteres.');
  } else if (jwtSecret.includes('change_me')) {
    errors.push("JWT_SECRET no debe ser el valor de ejemplo ('change_me...').");
  }

  const jwtRefresh = config['JWT_REFRESH_SECRET'];
  if (!jwtRefresh || typeof jwtRefresh !== 'string' || jwtRefresh.length < 16) {
    errors.push('JWT_REFRESH_SECRET debe definirse y tener al menos 16 caracteres.');
  } else if (jwtRefresh.includes('change_me')) {
    errors.push("JWT_REFRESH_SECRET no debe ser el valor de ejemplo ('change_me...').");
  }

  if (jwtSecret && jwtRefresh && jwtSecret === jwtRefresh) {
    errors.push('JWT_SECRET y JWT_REFRESH_SECRET no deben ser iguales.');
  }

  // Allowlist de módulos SSO: opcional. Ausente equivale a "ninguno habilitado".
  const moduleUrls = config['SSO_MODULE_URLS'];
  if (moduleUrls !== undefined && typeof moduleUrls !== 'string') {
    errors.push('SSO_MODULE_URLS debe ser texto con formato CODIGO=url,CODIGO=url.');
  } else if (moduleUrls === undefined) {
    config['SSO_MODULE_URLS'] = '';
  }

  // Infraestructura: se valida con los mismos parsers que usa la aplicacion.
  const rules: Array<() => unknown> = [
    () => parsePort(config['PORT']),
    () => parseTrustProxy(config['TRUST_PROXY']),
    () => parseSameSite(config['COOKIE_SAMESITE']),
    () => parseCookiePath(config['COOKIE_PATH']),
    () => parseCookieDomain(config['COOKIE_DOMAIN']),
    () => parseBoolean(config['COOKIE_SECURE'], 'COOKIE_SECURE', false),
  ];

  for (const rule of rules) {
    try {
      rule();
    } catch (error) {
      errors.push((error as Error).message);
    }
  }

  // SameSite=none exige Secure; sin esa combinacion el navegador descarta la cookie.
  const sameSite = String(config['COOKIE_SAMESITE'] ?? 'lax')
    .trim()
    .toLowerCase();
  const secure = config['COOKIE_SECURE'] === true || config['COOKIE_SECURE'] === 'true';
  if (sameSite === 'none' && !secure) {
    errors.push("COOKIE_SECURE debe ser true cuando COOKIE_SAMESITE es 'none'.");
  }

  if (errors.length) {
    throw new Error(`Configuración inválida:\n- ${errors.join('\n- ')}`);
  }

  return config;
}
