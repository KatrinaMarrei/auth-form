import { isProfile, type Credentials, type Profile } from './core';

export async function loginRequest(input: Credentials | { provider: string }): Promise<Profile> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, 8000);
  try {
    const response = await fetch(new URL('api/login', document.baseURI), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Demo-Error':
          new URLSearchParams(window.location.search).get('apiError') === '1' ? '1' : '0',
      },
      body: JSON.stringify(input),
      signal: controller.signal,
    });
    const data: unknown = await response.json();
    if (!response.ok) {
      const message =
        data && typeof data === 'object' && 'message' in data && typeof data.message === 'string'
          ? data.message
          : 'Сервис временно недоступен. Попробуй снова.';
      throw new Error(message);
    }
    if (!isProfile(data)) throw new Error('Сервис вернул некорректный ответ.');
    return data;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError')
      throw new Error('Время ожидания истекло. Попробуй снова.', { cause: error });
    if (error instanceof TypeError)
      throw new Error('Нет соединения с учебным API. Попробуй снова.', { cause: error });
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
