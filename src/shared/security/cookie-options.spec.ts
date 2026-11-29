import { ConfigService } from '@nestjs/config';
import { buildRefreshCookieOptions, refreshCookiePath } from './cookie-options';

function configOf(values: Record<string, string> = {}): ConfigService {
  return {
    get: (key: string) => values[key],
  } as unknown as ConfigService;
}

describe('buildRefreshCookieOptions', () => {
  it('usa path /auth, lax, secure false y 7 dias por defecto', () => {
    const options = buildRefreshCookieOptions(configOf());

    expect(options).toMatchObject({
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      path: '/auth',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    expect(options.domain).toBeUndefined();
  });

  it('respeta COOKIE_PATH y COOKIE_DOMAIN de produccion', () => {
    const options = buildRefreshCookieOptions(
      configOf({
        COOKIE_PATH: '/api/auth',
        COOKIE_DOMAIN: '.sigesp.local',
        COOKIE_SECURE: 'true',
        REFRESH_TOKEN_TTL: '1h',
      }),
    );

    expect(options.path).toBe('/api/auth');
    expect(options.domain).toBe('.sigesp.local');
    expect(options.secure).toBe(true);
    expect(options.maxAge).toBe(3_600_000);
  });

  it('rechaza SameSite=none sin Secure', () => {
    expect(() =>
      buildRefreshCookieOptions(configOf({ COOKIE_SAMESITE: 'none' })),
    ).toThrow(/COOKIE_SECURE/);
  });
});

describe('refreshCookiePath', () => {
  it('devuelve /auth por defecto para que el logout borre la misma cookie', () => {
    expect(refreshCookiePath(configOf())).toBe('/auth');
  });

  it('devuelve el path configurado', () => {
    expect(refreshCookiePath(configOf({ COOKIE_PATH: '/api/auth' }))).toBe(
      '/api/auth',
    );
  });
});
