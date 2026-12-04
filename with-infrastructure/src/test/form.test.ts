import { expect, it } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/dom';
import html from '../../index.html?raw';
import { SESSION_KEY } from '../core';

it('показывает ошибки, входит, восстанавливает маршрут и выходит без сохранения пароля', async () => {
  localStorage.clear();
  sessionStorage.clear();
  document.body.innerHTML = html.slice(
    html.indexOf('<body>') + 6,
    html.indexOf('<script type="module"'),
  );
  window.location.hash = '/login';
  await import('../main');
  fireEvent.submit(document.querySelector('form') ?? document.body);
  expect(screen.getByText('Введи корректный адрес электронной почты.')).toBeVisible();
  expect(screen.getByLabelText('Электронная почта')).toHaveFocus();
  fireEvent.click(screen.getByRole('button', { name: 'Подставить демоданные' }));
  fireEvent.click(screen.getByRole('button', { name: 'Показать пароль' }));
  expect(screen.getByLabelText('Пароль', { exact: true })).toHaveAttribute('type', 'text');
  fireEvent.input(screen.getByLabelText('Пароль', { exact: true }), {
    target: { value: 'WrongPass1' },
  });
  fireEvent.submit(document.querySelector('form') ?? document.body);
  expect(screen.getByRole('button', { name: 'Входим…' })).toBeDisabled();
  await waitFor(
    () => {
      expect(screen.getByRole('alert')).toHaveTextContent('Неверная почта');
    },
    {
      timeout: 2500,
    },
  );
  fireEvent.click(screen.getByRole('button', { name: 'Подставить демоданные' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Сохранять сессию' }));
  fireEvent.submit(document.querySelector('form') ?? document.body);
  await screen.findByRole('heading', { name: 'Рады тебя видеть!' }, { timeout: 2500 });
  expect(localStorage.getItem(SESSION_KEY)).toContain('student@potok.dev');
  expect(localStorage.getItem(SESSION_KEY)).not.toContain('Passw0rd!');
  fireEvent.click(screen.getByRole('button', { name: 'Выйти' }));
  await screen.findByRole('heading', { name: 'С возвращением' });
  expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'GitHub' }));
  await screen.findByText('Способ входа: GitHub · демо', {}, { timeout: 2500 });
  expect(sessionStorage.getItem(SESSION_KEY)).toBeTruthy();
});
