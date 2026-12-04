import './styles.css';
import {
  authenticate,
  socialProfile,
  createSession,
  saveSession,
  loadSession,
  clearSession,
  validateCredentials,
  loadTheme,
  setTheme,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  type Profile,
  type Session,
  type FieldErrors,
} from './core';

function element<T extends HTMLElement>(selector: string, type: { new (): T }): T {
  const node = document.querySelector(selector);
  if (!(node instanceof type)) throw new Error(`Не найден элемент ${selector}`);
  return node;
}
const main = element('#main', HTMLElement);
const loginMarkup = main.innerHTML;
element('.skip-link', HTMLAnchorElement).addEventListener('click', (event) => {
  event.preventDefault();
  main.focus();
});
const themeButton = element('#theme-toggle', HTMLButtonElement);
let session: Session | null = loadSession();
let generation = 0;
let expiryTimer: ReturnType<typeof setTimeout> | undefined;
let toastTimer: ReturnType<typeof setTimeout> | undefined;

function notify(message: string): void {
  const toast = element('#toast', HTMLElement);
  toast.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.textContent = '';
  }, 5000);
}

function updateTheme(): void {
  const dark = document.documentElement.dataset['theme'] === 'dark';
  themeButton.setAttribute('aria-pressed', String(dark));
  themeButton.setAttribute('aria-label', dark ? 'Включить светлую тему' : 'Включить тёмную тему');
}
setTheme(loadTheme());
updateTheme();
themeButton.addEventListener('click', () => {
  setTheme(document.documentElement.dataset['theme'] === 'dark' ? 'light' : 'dark');
  updateTheme();
});

function celebrate(): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const container = element('#confetti', HTMLElement);
  container.replaceChildren();
  for (let index = 0; index < 38; index += 1) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.setProperty(
      '--confetti-color',
      ['#9372ed', '#efb958', '#77b9a2', '#e592bd'][index % 4] ?? '#9372ed',
    );
    piece.style.setProperty('--confetti-left', `${Math.random() * 100}%`);
    piece.style.setProperty('--confetti-delay', `${Math.random() * 0.5}s`);
    container.append(piece);
  }
  setTimeout(() => {
    container.replaceChildren();
  }, 3400);
}

function showErrors(errors: FieldErrors): void {
  for (const field of ['email', 'password'] as const) {
    const input = element(`#${field}`, HTMLInputElement);
    input.setAttribute('aria-invalid', String(Boolean(errors[field])));
    element(`#${field}-error`, HTMLElement).textContent = errors[field] ?? '';
  }
}

function finishLogin(profile: Profile, remember: boolean): void {
  session = createSession(profile);
  const stored = saveSession(session, remember);
  window.location.hash = '/dashboard';
  notify(
    stored
      ? 'Ты в кабинете. Удачного обучения!'
      : 'Вход выполнен. Хранилище недоступно — сессия действует до перезагрузки.',
  );
  celebrate();
}

function bindForm(): void {
  const form = element('#login-form', HTMLFormElement);
  const email = element('#email', HTMLInputElement);
  const password = element('#password', HTMLInputElement);
  const remember = element('#remember', HTMLInputElement);
  const submit = element('#login-button', HTMLButtonElement);
  const message = element('#form-message', HTMLElement);
  const controls = Array.from(main.querySelectorAll<HTMLButtonElement>('button'));
  let busy = false;
  const currentGeneration = generation;
  const setBusy = (value: boolean): void => {
    busy = value;
    form.setAttribute('aria-busy', String(value));
    for (const control of controls) control.disabled = value;
    email.disabled = value;
    password.disabled = value;
    remember.disabled = value;
    submit.innerHTML = value
      ? '<span class="spinner" aria-hidden="true"></span>Входим…'
      : 'Войти в кабинет';
  };
  const attempt = async (provider?: string): Promise<void> => {
    if (busy) return;
    const credentials = { email: email.value, password: password.value };
    const shouldRemember = remember.checked;
    const errors = provider ? {} : validateCredentials(credentials);
    showErrors(errors);
    message.textContent = '';
    if (Object.keys(errors).length > 0) {
      message.textContent = 'Проверь выделенные поля.';
      element(errors.email ? '#email' : '#password', HTMLInputElement).focus();
      return;
    }
    setBusy(true);
    await new Promise<void>((resolve) => setTimeout(resolve, 650));
    if (generation !== currentGeneration) return;
    try {
      finishLogin(provider ? socialProfile(provider) : authenticate(credentials), shouldRemember);
    } catch (error) {
      message.textContent =
        error instanceof Error ? error.message : 'Не удалось войти. Попробуй снова.';
      password.value = '';
      password.focus();
    } finally {
      if (generation === currentGeneration) {
        setBusy(false);
        if (message.textContent) password.focus();
      }
    }
  };
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void attempt();
  });
  for (const button of main.querySelectorAll<HTMLButtonElement>('[data-provider]')) {
    button.addEventListener('click', () => {
      const provider = button.dataset['provider'];
      if (provider) void attempt(provider);
    });
  }
  element('#fill-demo', HTMLButtonElement).addEventListener('click', () => {
    email.value = DEMO_EMAIL;
    password.value = DEMO_PASSWORD;
    showErrors({});
    message.textContent = '';
    email.focus();
    notify('Демоданные подставлены. Можно входить.');
  });
  element('#password-toggle', HTMLButtonElement).addEventListener('click', (event) => {
    const button = event.currentTarget;
    if (!(button instanceof HTMLButtonElement)) return;
    const visible = password.type === 'password';
    password.type = visible ? 'text' : 'password';
    button.textContent = visible ? 'Скрыть' : 'Показать';
    button.setAttribute('aria-label', visible ? 'Скрыть пароль' : 'Показать пароль');
    button.setAttribute('aria-pressed', String(visible));
  });
  for (const input of [email, password])
    input.addEventListener('input', () => {
      input.setAttribute('aria-invalid', 'false');
      element(`#${input.id}-error`, HTMLElement).textContent = '';
      message.textContent = '';
    });
}

function render(focus = true): void {
  generation += 1;
  clearTimeout(expiryTimer);
  if (session)
    expiryTimer = setTimeout(
      () => {
        session = null;
        clearSession();
        window.location.hash = '/login';
        notify('Сессия истекла. Войди снова.');
      },
      Math.max(0, session.expiresAt - Date.now()),
    );
  const route = window.location.hash.slice(1) || '/login';
  if (session && session.expiresAt <= Date.now()) {
    session = null;
    clearSession();
  }
  if (route === '/dashboard' && !session) {
    window.location.replace('#/login');
    return;
  }
  if (route === '/login' && session) {
    window.location.replace('#/dashboard');
    return;
  }
  if (route === '/login') {
    main.innerHTML = loginMarkup;
    bindForm();
    document.title = 'Поток — вход в учебный кабинет';
  } else if (route === '/dashboard' && session) {
    main.innerHTML =
      '<section class="page-panel"><p class="eyebrow">Личный кабинет · демо</p><h1>Рады тебя видеть!</h1><p id="profile-email" class="profile-label"></p><p id="profile-provider"></p><p>Сегодня — хороший день, чтобы узнать что-то новое.</p><div class="dashboard-grid"><article class="course"><span class="badge">Разработка</span><h2>Основы JavaScript</h2><p>Твой следующий урок: функции</p><label for="js-progress">Пройдено 68%</label><progress id="js-progress" max="100" value="68">68%</progress></article><article class="course"><span class="badge">Дизайн</span><h2>Дизайн интерфейсов</h2><p>Твой следующий урок: типографика</p><label for="design-progress">Пройдено 32%</label><progress id="design-progress" max="100" value="32">32%</progress></article></div><p>Прогресс — иллюстрация интерфейса, реальные курсы здесь не подключены.</p><nav aria-label="Действия кабинета"><button class="secondary-button" id="celebrate" type="button">Отметить маленькую победу ✦</button><button class="secondary-button" id="logout" type="button">Выйти</button></nav></section>';
    element('#profile-email', HTMLElement).textContent = session.profile.email;
    element('#profile-provider', HTMLElement).textContent =
      `Способ входа: ${session.profile.provider}`;
    element('#logout', HTMLButtonElement).addEventListener('click', () => {
      const cleared = clearSession();
      session = null;
      window.location.hash = '/login';
      notify(
        cleared ? 'Ты вышел из кабинета.' : 'Ты вышел. Браузер не разрешил очистить хранилище.',
      );
    });
    element('#celebrate', HTMLButtonElement).addEventListener('click', () => {
      celebrate();
      notify('Каждый шаг имеет значение. Так держать!');
    });
    document.title = 'Поток — личный кабинет';
  } else {
    const privacy = route === '/privacy';
    const help = route === '/help';
    main.innerHTML = `<section class="page-panel"><p class="eyebrow">Поток · учебный проект</p><h1>${privacy ? 'Твои данные' : help ? 'Всегда рядом' : 'Страница не найдена'}</h1>${privacy ? '<p>Это демонстрация интерфейса, а не сервис настоящей авторизации. Не вводи реальные пароли.</p><h2>Что сохраняется</h2><p>В браузере хранятся тема, введённая почта и учебный профиль с датой окончания сессии. Пароль не сохраняется и не попадает в адрес страницы.</p><p>Без галочки профиль хранится в sessionStorage до закрытия вкладки. С галочкой — в localStorage до выхода или до истечения семи дней. Это не защищённая серверная сессия.</p><p>Кнопка «Выйти» очищает профиль из обоих хранилищ.</p>' : help ? '<p>В учебном режиме доступ уже есть. Используй данные ниже или демонстрационные кнопки GitHub и Google.</p><h2>Данные для входа</h2><p>Почта: student@potok.dev<br>Пароль: Passw0rd!</p><h2>Если не получается</h2><ul><li>Пароль чувствителен к регистру. Пробелы в пароле не удаляются.</li><li>Восстановление пароля и регистрация в демонстрации не подключены.</li><li>Кнопка темы находится в шапке; все элементы доступны с клавиатуры.</li></ul>' : '<p>Такого адреса здесь нет. Вернись ко входу или в свой кабинет.</p>'}<a class="primary-button" href="#/${session ? 'dashboard' : 'login'}">${session ? 'Вернуться в кабинет' : 'Вернуться ко входу'}</a></section>`;
    document.title = privacy
      ? 'Поток — конфиденциальность'
      : help
        ? 'Поток — помощь'
        : 'Поток — страница не найдена';
  }
  if (focus) main.focus();
}
window.addEventListener('hashchange', () => {
  render();
});
window.addEventListener('storage', (event) => {
  if (event.key === 'potok.session.v1' || event.key === null) {
    session = loadSession();
    render();
  }
});
let keys = '';
window.addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLInputElement || event.ctrlKey || event.altKey || event.metaKey)
    return;
  keys = (keys + event.key.toLowerCase()).slice(-5);
  if (keys === 'potok') {
    celebrate();
    notify('Пасхалка найдена! У тебя отличный поток идей.');
    keys = '';
  }
});
render(false);
