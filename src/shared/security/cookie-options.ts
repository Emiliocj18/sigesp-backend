import { ConfigService } from '@nestjs/config';
import { CookieOptions } from 'express';
import {
  parseBoolean,
  parseCookieDomain,
  parseCookiePath,
  parseSameSite,
} from '../../config/server.config';

// Opciones para la cookie del refresh token (opción c del plan Parte B).
// HttpOnly: el JS del navegador no puede leerla, por lo que es inmune a robo por XSS.
// sameSite/secure se configuran por entorno
// (proxy same-origin: lax + true; puertos separados en prueba: lax + false).
export function buildRefreshCookieOptions(config: ConfigService): CookieOptions {
  const sameSite = parseSameSite(config.get<string>('COOKIE_SAMESITE'));
  const secure = parseBoolean(
    config.get<string>('COOKIE_SECURE'),
    'COOKIE_SECURE',
    false,
  );

  if (sameSite === 'none' && !secure) {
    throw new Error("COOKIE_SECURE debe ser true cuando COOKIE_SAMESITE es 'none'.");
  }

  const ttl = config.get<string>('REFRESH_TOKEN_TTL') ?? '7d';
  const domain = parseCookieDomain(config.get<string>('COOKIE_DOMAIN'));

  const options: CookieOptions = {
    httpOnly: true,
    sameSite,
    secure,
    path: refreshCookiePath(config),
    maxAge: parseTtlToMs(ttl),
  };

  if (domain) {
    options.domain = domain;
  }

  return options;
}

// Path con el que se emite y se borra la cookie: debe ser identico en logout.
export function refreshCookiePath(config: ConfigService): string {
  return parseCookiePath(config.get<string>('COOKIE_PATH'));
}

function parseTtlToMs(ttl: string): number {
  const match = ttl.match(/^(\d+)(ms|s|m|h|d)$/);
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const value = parseInt(match[1], 10);
  const factor =
    match[2] === 'ms'
      ? 1
      : match[2] === 's'
        ? 1000
        : match[2] === 'm'
          ? 60_000
          : match[2] === 'h'
            ? 3_600_000
            : 86_400_000;
  return value * factor;
}
