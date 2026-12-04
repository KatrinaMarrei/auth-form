import { useAuthStore } from '../store';
interface DashboardProps {
  notify: (message: string) => void;
  celebrate: () => void;
}
export function Dashboard({ notify, celebrate }: DashboardProps) {
  const session = useAuthStore((state) => state.session);
  const signOut = useAuthStore((state) => state.signOut);
  if (!session) return null;
  return (
    <section className="page-panel">
      <p className="eyebrow">Личный кабинет · демо</p>
      <h1>Рады тебя видеть!</h1>
      <p className="profile-label">{session.profile.email}</p>
      <p>Способ входа: {session.profile.provider}</p>
      <p>Сегодня - хороший день, чтобы узнать что-то новое.</p>
      <div className="dashboard-grid">
        {[
          {
            id: 'js',
            category: 'Разработка',
            title: 'Основы JavaScript',
            next: 'функции',
            progress: 68,
          },
          {
            id: 'design',
            category: 'Дизайн',
            title: 'Дизайн интерфейсов',
            next: 'типографика',
            progress: 32,
          },
        ].map((course) => (
          <article className="course" key={course.id}>
            <span className="badge">{course.category}</span>
            <h2>{course.title}</h2>
            <p>Твой следующий урок: {course.next}</p>
            <label htmlFor={`${course.id}-progress`}>Пройдено {course.progress}%</label>
            <progress id={`${course.id}-progress`} max={100} value={course.progress}>
              {course.progress}%
            </progress>
          </article>
        ))}
      </div>
      <p>Прогресс - иллюстрация интерфейса, реальные курсы здесь не подключены.</p>
      <nav aria-label="Действия кабинета">
        <button
          className="secondary-button"
          type="button"
          onClick={() => {
            celebrate();
            notify('Каждый шаг имеет значение. Так держать!');
          }}
        >
          Отметить маленькую победу ✦
        </button>
        <button
          className="secondary-button"
          type="button"
          onClick={() => {
            const cleared = signOut();
            notify(
              cleared
                ? 'Ты вышел из кабинета.'
                : 'Ты вышел. Браузер не разрешил очистить хранилище.',
            );
          }}
        >
          Выйти
        </button>
      </nav>
    </section>
  );
}
