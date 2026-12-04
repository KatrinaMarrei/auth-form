import { MantineProvider, createTheme } from '@mantine/core';
import '@mantine/core/styles/baseline.css';
import '@mantine/core/styles/default-css-variables.css';
import '@mantine/core/styles/global.css';
import '@mantine/core/styles/Paper.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import { HashRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { loadTheme, SESSION_KEY, setTheme } from './core';
import { useAuthStore } from './store';
import { Effects } from './components/Effects';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Information } from './pages/Information';

const uiTheme = createTheme({
  primaryColor: 'green',
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  defaultRadius: 'sm',
});

function Layout() {
  const session = useAuthStore((state) => state.session);
  const synchronize = useAuthStore((state) => state.synchronize);
  const signOut = useAuthStore((state) => state.signOut);
  const [theme, updateTheme] = useState(loadTheme);
  const [toast, setToast] = useState('');
  const [celebration, setCelebration] = useState(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  const location = useLocation();
  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => {
      setToast('');
    }, 5000);
  }, []);
  const celebrate = useCallback(() => {
    setCelebration((value) => value + 1);
  }, []);
  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );
  useEffect(() => {
    setTheme(theme);
  }, [theme]);
  useEffect(() => {
    const titles: Record<string, string> = {
      '/login': 'вход в учебный кабинет',
      '/dashboard': 'личный кабинет',
      '/help': 'помощь',
      '/privacy': 'конфиденциальность',
    };
    document.title = `Поток - ${titles[location.pathname] ?? 'страница не найдена'}`;
    if (!firstRender.current) mainRef.current?.focus();
    firstRender.current = false;
  }, [location.pathname]);
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === SESSION_KEY || event.key === null) synchronize();
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
    };
  }, [synchronize]);
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(
      () => {
        signOut();
        notify('Сессия истекла. Войди снова.');
      },
      Math.max(0, session.expiresAt - Date.now()),
    );
    return () => {
      clearTimeout(timer);
    };
  }, [session, signOut, notify]);
  return (
    <MantineProvider theme={uiTheme} forceColorScheme={theme}>
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          event.preventDefault();
          mainRef.current?.focus();
        }}
      >
        Перейти к содержимому
      </a>
      <header className="site-header">
        <Link className="brand" to="/login" aria-label="Поток - главная">
          <span className="brand-icon" aria-hidden="true">
            п
          </span>
          поток
        </Link>
        <nav className="header-tools" aria-label="Основная навигация">
          <Link className="nav-link" to="/help">
            Нужна помощь?
          </Link>
          <button
            className="icon-button"
            type="button"
            aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
            aria-pressed={theme === 'dark'}
            onClick={() => {
              updateTheme((current) => (current === 'dark' ? 'light' : 'dark'));
            }}
          >
            ◐
          </button>
        </nav>
      </header>
      <main className="site-main" id="main" tabIndex={-1} ref={mainRef}>
        <Routes>
          <Route path="/" element={<Navigate to={session ? '/dashboard' : '/login'} replace />} />
          <Route
            path="/login"
            element={
              session ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <Login notify={notify} celebrate={celebrate} />
              )
            }
          />
          <Route
            path="/dashboard"
            element={
              session ? (
                <Dashboard notify={notify} celebrate={celebrate} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route path="/help" element={<Information page="help" />} />
          <Route path="/privacy" element={<Information page="privacy" />} />
          <Route path="*" element={<Information page="missing" />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <span>© 2026 Поток · Учебный проект</span>
        <nav className="footer-links" aria-label="Дополнительная навигация">
          <Link to="/privacy">Конфиденциальность</Link>
          <Link to="/help">Помощь</Link>
        </nav>
      </footer>
      <Effects celebration={celebration} onCelebrate={celebrate} notify={notify} />
      <p className="toast" role="status" aria-live="polite">
        {toast}
      </p>
    </MantineProvider>
  );
}
export function App() {
  return (
    <HashRouter>
      <Layout />
    </HashRouter>
  );
}
