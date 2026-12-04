import { beforeEach, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { http, HttpResponse } from 'msw';
import { App } from '../App';
import {
  authenticate,
  createSession,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  SESSION_KEY,
  saveSession,
  THEME_KEY,
} from '../core';
import { useAuthStore } from '../store';
import { server } from './server';

beforeEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  useAuthStore.setState({ session: null });
  window.history.replaceState(null, '', '/#/login');
});

it('не имеет автоматически обнаруживаемых нарушений доступности формы', async () => {
  document.documentElement.lang = 'ru';
  render(<App />);
  const result = await axe.run(document, { rules: { 'color-contrast': { enabled: false } } });
  expect(result.violations).toEqual([]);
});

it('показывает ошибки и перемещает фокус к первому полю', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole('button', { name: 'Войти в кабинет' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Проверь выделенные поля.');
  expect(screen.getByLabelText('Электронная почта')).toHaveFocus();
  expect(screen.getByLabelText('Пароль', { exact: true })).toHaveAttribute('aria-invalid', 'true');
  expect(screen.getByLabelText('Пароль', { exact: true })).toHaveAttribute(
    'aria-describedby',
    'password-hint password-error',
  );
  await user.type(screen.getByLabelText('Электронная почта'), 'a');
  expect(screen.getByLabelText('Электронная почта')).toHaveAttribute('aria-invalid', 'false');
});

it('переключает видимость пароля, не отправляя форму', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole('button', { name: 'Подставить демоданные' }));
  await user.click(screen.getByRole('button', { name: 'Показать пароль' }));
  expect(screen.getByLabelText('Пароль', { exact: true })).toHaveAttribute('type', 'text');
  await user.click(screen.getByRole('button', { name: 'Скрыть пароль' }));
  expect(screen.getByLabelText('Пароль', { exact: true })).toHaveAttribute('type', 'password');
  expect(screen.getByRole('heading', { name: 'С возвращением' })).toBeVisible();
});

it('входит через API, сохраняет профиль по галочке и очищает его при выходе', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole('button', { name: 'Подставить демоданные' }));
  await user.click(screen.getByRole('checkbox', { name: 'Сохранять сессию' }));
  await user.click(screen.getByRole('button', { name: 'Войти в кабинет' }));
  expect(screen.getByRole('button', { name: 'Входим…' })).toBeDisabled();
  await screen.findByRole('heading', { name: 'Рады тебя видеть!' }, { timeout: 3000 });
  expect(screen.getByText(DEMO_EMAIL, { exact: true })).toBeVisible();
  expect(localStorage.getItem(SESSION_KEY)).toContain(DEMO_EMAIL);
  expect(localStorage.getItem(SESSION_KEY)).not.toContain(DEMO_PASSWORD);
  expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Выйти' }));
  await screen.findByRole('heading', { name: 'С возвращением' });
  expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
});

it('показывает отказ API при неверных данных и позволяет повторить вход', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.type(screen.getByLabelText('Электронная почта'), DEMO_EMAIL);
  await user.type(screen.getByLabelText('Пароль', { exact: true }), 'WrongPass1');
  await user.click(screen.getByRole('button', { name: 'Войти в кабинет' }));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Неверная почта'), {
    timeout: 3000,
  });
  expect(screen.getByLabelText('Пароль', { exact: true })).toHaveValue('');
  expect(useAuthStore.getState().session).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Подставить демоданные' }));
  await user.click(screen.getByRole('button', { name: 'Войти в кабинет' }));
  await screen.findByRole('heading', { name: 'Рады тебя видеть!' }, { timeout: 3000 });
  expect(sessionStorage.getItem(SESSION_KEY)).toContain(DEMO_EMAIL);
});

it.each(['GitHub', 'Google'])('выполняет демонстрационный вход через %s', async (provider) => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole('button', { name: provider }));
  await screen.findByText(`Способ входа: ${provider} · демо`, {}, { timeout: 3000 });
  expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  expect(sessionStorage.getItem(SESSION_KEY)).toBeTruthy();
});

it('переживает ошибку сервера без ложного входа', async () => {
  window.history.replaceState(null, '', '/?apiError=1#/login');
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole('button', { name: 'Подставить демоданные' }));
  await user.click(screen.getByRole('button', { name: 'Войти в кабинет' }));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('временно недоступен'), {
    timeout: 3000,
  });
  expect(useAuthStore.getState().session).toBeNull();
  expect(screen.getByRole('button', { name: 'Войти в кабинет' })).toBeEnabled();
});

it('не создаёт сессию из некорректного ответа сервера', async () => {
  server.use(http.post('*/api/login', () => HttpResponse.json({ unexpected: true })));
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole('button', { name: 'GitHub' }));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('некорректный ответ'));
  expect(useAuthStore.getState().session).toBeNull();
});

it('показывает сетевую ошибку и разрешает повторную попытку', async () => {
  server.use(http.post('*/api/login', () => HttpResponse.error()));
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole('button', { name: 'Google' }));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Нет соединения'));
  expect(screen.getByRole('button', { name: 'Google' })).toBeEnabled();
});

it('защищает маршрут кабинета и восстанавливает сохранённую сессию', async () => {
  window.history.replaceState(null, '', '/#/dashboard');
  const view = render(<App />);
  await screen.findByRole('heading', { name: 'С возвращением' });
  view.unmount();
  saveSession(createSession(authenticate({ email: DEMO_EMAIL, password: DEMO_PASSWORD })), true);
  useAuthStore.getState().synchronize();
  render(<App />);
  await screen.findByRole('heading', { name: 'Рады тебя видеть!' });
});

it('сохраняет тему, открывает помощь, конфиденциальность и страницу 404', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole('button', { name: 'Включить тёмную тему' }));
  expect(localStorage.getItem(THEME_KEY)).toBe('dark');
  expect(document.documentElement.dataset['theme']).toBe('dark');
  await user.click(screen.getByRole('link', { name: 'Забыли пароль?' }));
  expect(screen.getByRole('heading', { name: 'Всегда рядом' })).toBeVisible();
  expect(document.getElementById('main')).toHaveFocus();
  await user.click(screen.getByRole('link', { name: 'Конфиденциальность' }));
  expect(screen.getByRole('heading', { name: 'Твои данные' })).toBeVisible();
  window.location.hash = '/missing';
  await screen.findByRole('heading', { name: 'Страница не найдена' });
});

it('игнорирует ответ после ухода со страницы входа', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole('button', { name: 'GitHub' }));
  await user.click(screen.getByRole('link', { name: 'Нужна помощь?' }));
  await new Promise((resolve) => setTimeout(resolve, 650));
  expect(screen.getByRole('heading', { name: 'Всегда рядом' })).toBeVisible();
  expect(useAuthStore.getState().session).toBeNull();
});

it('находит пасхалку с клавиатуры вне полей', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.keyboard('potok');
  expect(screen.getByRole('status')).toHaveTextContent('Пасхалка найдена');
});
