import { validateEnv } from './validation';

function baseConfig(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    JWT_SECRET: 'a'.repeat(32),
    JWT_REFRESH_SECRET: 'b'.repeat(32),
    ...overrides,
  };
}

describe('validateEnv', () => {
  it('acepta una configuracion minima con default de SSO vacio', () => {
    const config = baseConfig();

    expect(() => validateEnv(config)).not.toThrow();
    expect(config['SSO_MODULE_URLS']).toBe('');
  });

  it('acepta valores validos de infraestructura', () => {
    const config = baseConfig({
      PORT: '3100',
      TRUST_PROXY: '1',
      COOKIE_SAMESITE: 'lax',
      COOKIE_SECURE: 'true',
      COOKIE_PATH: '/api/auth',
      COOKIE_DOMAIN: '.sigesp.local',
    });

    expect(() => validateEnv(config)).not.toThrow();
  });

  it('rechaza PORT fuera de rango', () => {
    expect(() => validateEnv(baseConfig({ PORT: '70000' }))).toThrow(/PORT/);
    expect(() => validateEnv(baseConfig({ PORT: 'abc' }))).toThrow(/PORT/);
  });

  it('rechaza TRUST_PROXY invalido', () => {
    expect(() => validateEnv(baseConfig({ TRUST_PROXY: 'true' }))).toThrow(
      /TRUST_PROXY/,
    );
  });

  it('rechaza COOKIE_SAMESITE fuera de lax|none|strict', () => {
    expect(() => validateEnv(baseConfig({ COOKIE_SAMESITE: 'samesite' }))).toThrow(
      /COOKIE_SAMESITE/,
    );
  });

  it('rechaza SameSite=none sin Secure', () => {
    expect(() =>
      validateEnv(baseConfig({ COOKIE_SAMESITE: 'none', COOKIE_SECURE: 'false' })),
    ).toThrow(/COOKIE_SECURE/);
  });

  it('rechaza COOKIE_PATH sin barra inicial', () => {
    expect(() => validateEnv(baseConfig({ COOKIE_PATH: 'api/auth' }))).toThrow(
      /COOKIE_PATH/,
    );
  });

  it('rechaza COOKIE_DOMAIN con protocolo o ruta', () => {
    expect(() =>
      validateEnv(baseConfig({ COOKIE_DOMAIN: 'https://sigesp.local' })),
    ).toThrow(/COOKIE_DOMAIN/);
  });

  it('rechaza COOKIE_SECURE que no sea booleano', () => {
    expect(() => validateEnv(baseConfig({ COOKIE_SECURE: 'yes' }))).toThrow(
      /COOKIE_SECURE/,
    );
  });

  it('sigue rechazando secretos debiles o iguales', () => {
    expect(() => validateEnv(baseConfig({ JWT_SECRET: 'change_me' }))).toThrow(
      /JWT_SECRET/,
    );
    expect(() =>
      validateEnv(baseConfig({ JWT_REFRESH_SECRET: 'a'.repeat(32) })),
    ).toThrow(/no deben ser iguales/);
  });
});
