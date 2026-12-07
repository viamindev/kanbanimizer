import { ApiError } from '@/shared/api/client';

/** Человекочитаемый текст ошибки. `raw` — показать сообщение сервера как есть (формы входа). */
export function describeError(error: unknown, raw = false): string {
  if (error instanceof ApiError && !raw) {
    if (error.status === 401) return 'Сессия истекла. Войди в аккаунт снова.';
    if (error.status === 403) return 'Недостаточно прав для этого действия.';
    if (error.status === 404) return 'Объект не найден или доступ к нему закрыт.';
  }
  if (error instanceof ApiError) return error.message || `Ошибка ${error.status}`;
  return error instanceof Error ? error.message : 'Неизвестная ошибка';
}
