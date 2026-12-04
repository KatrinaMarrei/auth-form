import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { Link } from 'react-router-dom';
import { Field } from '../components/Field';
import { DEMO_EMAIL, DEMO_PASSWORD, validateCredentials, type FieldErrors } from '../core';
import { loginRequest } from '../api';
import { useAuthStore } from '../store';

interface LoginProps {
  notify: (message: string) => void;
  celebrate: () => void;
}
export function Login({ notify, celebrate }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const signIn = useAuthStore((state) => state.signIn);
  const active = useRef(true);
  const pending = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const attempt = async (provider?: string) => {
    if (pending.current) return;
    const nextErrors = provider ? {} : validateCredentials({ email, password });
    setErrors(nextErrors);
    setMessage('');
    if (Object.keys(nextErrors).length > 0) {
      setMessage('Проверь выделенные поля.');
      document.getElementById(nextErrors.email ? 'email' : 'password')?.focus();
      return;
    }
    pending.current = true;
    setBusy(true);
    try {
      const profile = await loginRequest(provider ? { provider } : { email, password });
      if (!active.current) return;
      const saved = signIn(profile, remember);
      notify(
        saved
          ? 'Ты в кабинете. Удачного обучения!'
          : 'Вход выполнен. Хранилище недоступно — сессия действует до перезагрузки.',
      );
      celebrate();
    } catch (error) {
      if (!active.current) return;
      setMessage(error instanceof Error ? error.message : 'Не удалось войти. Попробуй снова.');
      setPassword('');
    } finally {
      if (active.current) {
        pending.current = false;
        setBusy(false);
      }
    }
  };
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    void attempt();
  };
  const change = (field: 'email' | 'password', value: string) => {
    if (field === 'email') setEmail(value);
    else setPassword(value);
    setErrors((current) => {
      const next = { ...current };
      if (field === 'email') delete next.email;
      else delete next.password;
      return next;
    });
    setMessage('');
  };
  return (
    <div className="login-layout">
      <section className="hero" aria-labelledby="welcome-title">
        <p className="eyebrow">Твоё пространство для роста</p>
        <h1 id="welcome-title">
          Большие идеи
          <br />
          начинаются
          <br />
          <span>с одного шага.</span>
        </h1>
        <p className="hero-copy">
          Возвращайся к любимым курсам, пробуй новое и двигайся вперёд. В своём темпе.
        </p>
        <div className="hero-points">
          <span>Учись где удобно</span>
          <span>Следи за прогрессом</span>
        </div>
        <div className="scene" aria-hidden="true">
          <div className="scene-glow"></div>
          <div className="orbit"></div>
          <article className="lesson-card">
            <div className="lesson-icon">&lt;/&gt;</div>
            <h3>Основы JavaScript</h3>
            <p>Ещё один шаг к цели</p>
            <div className="mini-progress"></div>
          </article>
          <article className="lesson-card second">
            <div className="lesson-icon">✦</div>
            <h3>Дизайн интерфейсов</h3>
            <p>Создавай то, что любишь</p>
            <div className="mini-progress"></div>
          </article>
          <span className="spark">✧</span>
        </div>
        <p className="scene-caption">Маленькие шаги. Большие возможности.</p>
      </section>
      <section className="auth-card" aria-labelledby="login-title">
        <h2 id="login-title">С возвращением</h2>
        <p className="card-intro">Войди, чтобы продолжить свой путь.</p>
        <div className="social-buttons">
          {['GitHub', 'Google'].map((provider) => (
            <button
              key={provider}
              type="button"
              className="secondary-button"
              disabled={busy}
              onClick={() => {
                void attempt(provider);
              }}
            >
              <span className="social-symbol" aria-hidden="true">
                {provider === 'GitHub' ? '◉' : 'G'}
              </span>
              {provider}
            </button>
          ))}
        </div>
        <p className="divider">или с помощью почты</p>
        <form id="login-form" method="post" onSubmit={submit} noValidate aria-busy={busy}>
          <Field
            name="email"
            value={email}
            onChange={(value) => {
              change('email', value);
            }}
            error={errors.email}
            disabled={busy}
          />
          <Field
            name="password"
            value={password}
            onChange={(value) => {
              change('password', value);
            }}
            error={errors.password}
            disabled={busy}
          />
          <div className="form-options">
            <label className="checkbox-label" htmlFor="remember">
              <input
                id="remember"
                type="checkbox"
                checked={remember}
                onChange={(event) => {
                  setRemember(event.target.checked);
                }}
                disabled={busy}
              />
              Сохранять сессию
            </label>
            <Link to="/help">Забыли пароль?</Link>
          </div>
          <p className="message" role="alert" aria-atomic="true">
            {message}
          </p>
          <button className="primary-button" type="submit" disabled={busy}>
            {busy && <span className="spinner" aria-hidden="true" />}
            {busy ? 'Входим…' : 'Войти в кабинет'}
          </button>
        </form>
        <p className="signup-note">
          Впервые здесь? <Link to="/help">Как получить доступ</Link>
        </p>
        <div className="demo-box">
          <p className="demo-title">Учебный режим</p>
          <p>student@potok.dev · Passw0rd!</p>
          <button
            className="text-button"
            type="button"
            disabled={busy}
            onClick={() => {
              setEmail(DEMO_EMAIL);
              setPassword(DEMO_PASSWORD);
              setErrors({});
              setMessage('');
              document.getElementById('email')?.focus();
              notify('Демоданные подставлены. Можно входить.');
            }}
          >
            Подставить демоданные
          </button>
          <p>Соцсети тоже работают в деморежиме.</p>
        </div>
      </section>
    </div>
  );
}
