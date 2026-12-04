export const DEMO_EMAIL = 'student@potok.dev';
export const DEMO_PASSWORD = 'Passw0rd!';
export const SESSION_KEY = 'potok.session.v1';
export const THEME_KEY = 'potok.theme.v1';
export const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;
export interface Credentials {
  email: string;
  password: string;
}
export interface Profile {
  email: string;
  name: string;
  provider: string;
}
export interface Session {
  profile: Profile;
  expiresAt: number;
}
export interface FieldErrors {
  email?: string;
  password?: string;
}
export interface StoragePair {
  local: Storage;
  session: Storage;
}
export type Theme = 'light' | 'dark';

export function validateCredentials({ email, password }: Credentials): FieldErrors {
  const errors: FieldErrors = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 254) {
    errors.email = 'Введи корректный адрес электронной почты.';
  }
  if (
    password.length < 8 ||
    password.length > 72 ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/\d/.test(password)
  ) {
    errors.password = 'Нужно 8–72 символа, заглавная и строчная латинские буквы и цифра.';
  }
  return errors;
}

export const normalizeEmail = (email: string): string => email.trim().toLowerCase();

export function authenticate(credentials: Credentials): Profile {
  if (Object.keys(validateCredentials(credentials)).length > 0)
    throw new Error('Проверь поля формы.');
  if (normalizeEmail(credentials.email) !== DEMO_EMAIL || credentials.password !== DEMO_PASSWORD) {
    throw new Error('Неверная почта или пароль. Попробуй демоданные.');
  }
  return { email: normalizeEmail(credentials.email), name: 'Студент', provider: 'Почта' };
}

export function socialProfile(provider: string): Profile {
  if (provider !== 'GitHub' && provider !== 'Google') throw new Error('Неизвестный провайдер.');
  return { email: DEMO_EMAIL, name: 'Студент', provider: `${provider} · демо` };
}

export function isProfile(value: unknown): value is Profile {
  if (
    !value ||
    typeof value !== 'object' ||
    !('email' in value) ||
    !('name' in value) ||
    !('provider' in value)
  )
    return false;
  return (
    typeof value.email === 'string' &&
    typeof value.name === 'string' &&
    typeof value.provider === 'string' &&
    value.email.length <= 254 &&
    value.name.length <= 100 &&
    value.provider.length <= 60 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)
  );
}

export function createSession(profile: Profile, now = Date.now()): Session {
  return { profile, expiresAt: now + SESSION_DURATION };
}

export function parseSession(raw: string | null, now = Date.now()): Session | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || !('profile' in value) || !('expiresAt' in value))
      return null;
    if (
      !isProfile(value.profile) ||
      typeof value.expiresAt !== 'number' ||
      !Number.isFinite(value.expiresAt) ||
      value.expiresAt <= now ||
      value.expiresAt > now + SESSION_DURATION
    )
      return null;
    return { profile: value.profile, expiresAt: value.expiresAt };
  } catch {
    return null;
  }
}

export function browserStorage(): StoragePair | null {
  try {
    return { local: window.localStorage, session: window.sessionStorage };
  } catch {
    return null;
  }
}

export function clearSession(storage = browserStorage()): boolean {
  if (!storage) return false;
  let success = true;
  for (const target of [storage.local, storage.session]) {
    try {
      target.removeItem(SESSION_KEY);
    } catch {
      success = false;
    }
  }
  return success;
}

export function saveSession(
  session: Session,
  remember: boolean,
  storage = browserStorage(),
): boolean {
  if (!storage) return false;
  if (!clearSession(storage)) return false;
  try {
    const safeSession: Session = {
      profile: {
        email: session.profile.email,
        name: session.profile.name,
        provider: session.profile.provider,
      },
      expiresAt: session.expiresAt,
    };
    (remember ? storage.local : storage.session).setItem(SESSION_KEY, JSON.stringify(safeSession));
    return true;
  } catch {
    return false;
  }
}

export function loadSession(storage = browserStorage()): Session | null {
  if (!storage) return null;
  for (const target of [storage.session, storage.local]) {
    try {
      const raw = target.getItem(SESSION_KEY);
      const session = parseSession(raw);
      if (session) return session;
      if (raw) target.removeItem(SESSION_KEY);
    } catch {
      continue;
    }
  }
  return null;
}

export function loadTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {}
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function setTheme(theme: Theme): void {
  document.documentElement.dataset['theme'] = theme;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {}
}
