import { expect, it } from 'vitest';
import axe from 'axe-core';
import html from '../../index.html?raw';

it('не имеет автоматически обнаруживаемых нарушений доступности формы', async () => {
  document.documentElement.lang = 'ru';
  document.title = 'Поток - вход в учебный кабинет';
  document.body.innerHTML = html.slice(
    html.indexOf('<body>') + 6,
    html.indexOf('<script type="module"'),
  );
  const result = await axe.run(document, { rules: { 'color-contrast': { enabled: false } } });
  expect(result.violations).toEqual([]);
});
