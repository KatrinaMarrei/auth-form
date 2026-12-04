import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Не найден корневой элемент.');
const root = createRoot(rootElement);
try {
  const { worker } = await import('./mocks/browser');
  await worker.start({
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
    onUnhandledFrame: 'bypass',
    quiet: true,
  });
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
} catch {
  root.render(
    <main className="site-main">
      <section className="page-panel">
        <h1>Не удалось запустить учебный API</h1>
        <p>
          Открой проект через localhost или HTTPS и разреши Service Worker в браузере. Затем обнови
          страницу.
        </p>
        <button
          className="primary-button"
          type="button"
          onClick={() => {
            window.location.reload();
          }}
        >
          Попробовать снова
        </button>
      </section>
    </main>,
  );
}
