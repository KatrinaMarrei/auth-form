import { delay, http, HttpResponse } from 'msw';
import { authenticate, socialProfile } from '../core';

export const handlers = [
  http.post('*/api/login', async ({ request }) => {
    await delay(450);
    if (request.headers.get('X-Demo-Error') === '1')
      return HttpResponse.json(
        { message: 'Учебный API временно недоступен. Попробуй снова.' },
        { status: 503 },
      );
    try {
      const body: unknown = await request.json();
      if (!body || typeof body !== 'object')
        return HttpResponse.json({ message: 'Некорректный запрос.' }, { status: 400 });
      if ('provider' in body && typeof body.provider === 'string')
        return HttpResponse.json(socialProfile(body.provider));
      if (
        !('email' in body) ||
        !('password' in body) ||
        typeof body.email !== 'string' ||
        typeof body.password !== 'string'
      )
        return HttpResponse.json({ message: 'Некорректный запрос.' }, { status: 400 });
      return HttpResponse.json(authenticate({ email: body.email, password: body.password }));
    } catch (error) {
      return HttpResponse.json(
        { message: error instanceof Error ? error.message : 'Не удалось войти.' },
        { status: 401 },
      );
    }
  }),
];
