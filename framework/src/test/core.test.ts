import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  authenticate,
  browserStorage,
  clearSession,
  createSession,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  isProfile,
  loadSession,
  loadTheme,
  normalizeEmail,
  parseSession,
  saveSession,
  SESSION_DURATION,
  SESSION_KEY,
  setTheme,
  socialProfile,
  THEME_KEY,
  validateCredentials,
  type StoragePair,
} from '../core';

const credentials = { email: DEMO_EMAIL, password: DEMO_PASSWORD };
const profile = authenticate(credentials);
const storage = (): StoragePair => ({ local: localStorage, session: sessionStorage });
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
describe('валидация и авторизация', () => {
  it('принимает корректные данные и нормализует только почту', () => {
    expect(validateCredentials(credentials)).toEqual({});
    expect(normalizeEmail('  STUDENT@POTOK.DEV ')).toBe(DEMO_EMAIL);
    expect(authenticate({ ...credentials, email: ' STUDENT@POTOK.DEV ' })).toEqual(profile);
  });
  it.each(['', 'abc', 'a@b', 'a b@site.ru', `${'a'.repeat(250)}@b.ru`])(
    'отклоняет почту %s',
    (email) => {
      expect(validateCredentials({ ...credentials, email }).email).toBeTruthy();
    },
  );
  it.each(['', 'Short1', 'alllowercase1', 'ALLUPPERCASE1', 'NoDigitsHere', `Aa1${'x'.repeat(70)}`])(
    'отклоняет слабый пароль %s',
    (password) => {
      expect(validateCredentials({ ...credentials, password }).password).toBeTruthy();
    },
  );
  it('не удаляет пробелы из пароля и проверяет точную комбинацию', () => {
    expect(() => authenticate({ ...credentials, password: `${DEMO_PASSWORD} ` })).toThrow(
      'Неверная почта',
    );
    expect(() => authenticate({ ...credentials, email: 'other@potok.dev' })).toThrow(
      'Неверная почта',
    );
    expect(() => authenticate({ email: '', password: '' })).toThrow('Проверь поля');
  });
  it('ограничивает демонстрационные социальные провайдеры', () => {
    expect(socialProfile('GitHub').provider).toBe('GitHub · демо');
    expect(socialProfile('Google').provider).toBe('Google · демо');
    expect(() => socialProfile('unknown')).toThrow();
  });
  it.each([
    null,
    'bad',
    {},
    { email: 12, name: 'a', provider: 'b' },
    { email: 'bad', name: 'a', provider: 'b' },
    { ...profile, name: 'a'.repeat(101) },
    { ...profile, provider: 'a'.repeat(61) },
  ])('проверяет структуру профиля', (value) => {
    expect(isProfile(value)).toBe(false);
  });
});
describe('жизненный цикл учебной сессии', () => {
  it('сохраняет введённую почту, не сохраняя пароль и лишние поля', () => {
    const unsafeProfile = { ...profile, password: DEMO_PASSWORD };
    expect(saveSession(createSession(unsafeProfile), false, storage())).toBe(true);
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    expect(sessionStorage.getItem(SESSION_KEY)).not.toContain(DEMO_PASSWORD);
    expect(loadSession(storage())?.profile.email).toBe(DEMO_EMAIL);
  });
  it('переносит сессию между хранилищами и удаляет из обоих при выходе', () => {
    const session = createSession(profile);
    saveSession(session, false, storage());
    saveSession(session, true, storage());
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
    expect(loadSession(storage())).toEqual(session);
    expect(clearSession(storage())).toBe(true);
    expect(loadSession(storage())).toBeNull();
  });
  it('отклоняет просроченные, повреждённые и слишком далёкие сессии', () => {
    const now = 10000;
    expect(createSession(profile, now).expiresAt).toBe(now + SESSION_DURATION);
    expect(parseSession(JSON.stringify(createSession(profile, now)), now)).not.toBeNull();
    for (const raw of [
      null,
      '{',
      'null',
      '[]',
      '{}',
      '4',
      JSON.stringify({ profile, expiresAt: now }),
      JSON.stringify({ profile, expiresAt: now + SESSION_DURATION + 1 }),
      JSON.stringify({ profile, expiresAt: 'tomorrow' }),
      JSON.stringify({ profile: {}, expiresAt: now + 10 }),
    ]) {
      expect(parseSession(raw, now)).toBeNull();
    }
    localStorage.setItem(SESSION_KEY, '{');
    expect(loadSession(storage())).toBeNull();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });
  it('продолжает работать без доступного хранилища', () => {
    expect(loadSession(null)).toBeNull();
    expect(saveSession(createSession(profile), true, null)).toBe(false);
    expect(clearSession(null)).toBe(false);
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    } as unknown as Storage;
    expect(clearSession({ local: blocked, session: blocked })).toBe(false);
    expect(saveSession(createSession(profile), true, { local: blocked, session: blocked })).toBe(
      false,
    );
    expect(loadSession({ local: blocked, session: blocked })).toBeNull();
    const full = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => undefined,
    } as unknown as Storage;
    expect(saveSession(createSession(profile), true, { local: full, session: full })).toBe(false);
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(browserStorage()).toBeNull();
    expect(loadTheme()).toBe('light');
    expect(() => {
      setTheme('dark');
    }).not.toThrow();
  });
});
describe('тема', () => {
  it('учитывает сохранённый выбор и системную тему', () => {
    expect(loadTheme()).toBe('light');
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    expect(loadTheme()).toBe('dark');
    setTheme('light');
    expect(localStorage.getItem(THEME_KEY)).toBe('light');
    expect(document.documentElement.dataset['theme']).toBe('light');
    expect(loadTheme()).toBe('light');
    setTheme('dark');
    expect(loadTheme()).toBe('dark');
  });
});
