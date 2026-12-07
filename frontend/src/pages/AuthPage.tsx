import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { signIn } from '@/shared/api/client';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Logo } from '@/shared/ui/logo';
import { ErrorAlert } from '@/shared/ui/page';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const register = mode === 'register';
  const navigate = useNavigate();
  const cache = useQueryClient();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError(null);
    try {
      await signIn(mode, values);
      cache.clear();
      navigate('/projects');
    } catch (e) {
      setError(e);
    }
    setBusy(false);
  }

  return <div className="grid min-h-svh lg:grid-cols-2">
    <main className="flex flex-col p-6 sm:p-10">
      <p className="flex items-center gap-2 font-semibold tracking-tight"><Logo /> Canbanimizer</p>
      <div className="m-auto grid w-full max-w-sm gap-6 py-10">
        <h1 className="text-3xl font-semibold tracking-tight">{register ? 'Создать аккаунт' : 'Вход'}</h1>
        <form className="grid gap-5" onSubmit={submit}>
          <ErrorAlert error={error} raw />
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required className="h-10" />
          </div>
          {register && <div className="grid gap-2">
            <Label htmlFor="username">Имя пользователя</Label>
            <Input id="username" name="username" minLength={4} maxLength={80} autoComplete="username" required className="h-10" aria-describedby="username-hint" />
            <p id="username-hint" className="text-sm text-muted-foreground">Не короче 4 символов</p>
          </div>}
          <div className="grid gap-2">
            <Label htmlFor="password">Пароль</Label>
            <Input id="password" name="password" type="password" minLength={8} required className="h-10"
              autoComplete={register ? 'new-password' : 'current-password'} aria-describedby={register ? 'password-hint' : undefined} />
            {register && <p id="password-hint" className="text-sm text-muted-foreground">Не короче 8 символов</p>}
          </div>
          <Button size="lg" disabled={busy}>{busy ? 'Отправляю…' : register ? 'Создать аккаунт' : 'Войти'}</Button>
        </form>
        <p className="text-sm text-muted-foreground">
          {register ? 'Уже есть аккаунт? ' : 'Ещё нет аккаунта? '}
          <Link className="font-medium text-foreground underline underline-offset-4" to={register ? '/login' : '/register'}>
            {register ? 'Войти' : 'Создать'}
          </Link>
        </p>
      </div>
    </main>
    <AuthArt />
  </div>;
}

const artColumns = [[64, 96, 56, 80], [112, 64], [72, 88, 120]];

/** Абстрактная доска — украшение, только на широких экранах. */
function AuthArt() {
  return <div aria-hidden="true" className="relative hidden overflow-hidden bg-brand lg:block">
    <div className="absolute top-1/2 left-16 flex -translate-y-1/2 -rotate-6 items-start gap-5">
      {artColumns.map((cards, column) => <div key={cards.join()} className="flex w-60 flex-col gap-3 rounded-xl bg-black/8 p-3"
        style={{ marginTop: column * 48 }}>
        <div className="h-3 w-24 rounded-full bg-black/70" />
        {cards.map((height, index) => <div key={height} style={{ height }}
          className={column === 1 && index === 0 ? 'rotate-6 rounded-lg bg-[#17181c] p-3 shadow-xl' : 'rounded-lg bg-white p-3 shadow-sm'}>
          <div className={column === 1 && index === 0 ? 'h-2 w-2/3 rounded-full bg-brand' : 'h-2 w-2/3 rounded-full bg-black/15'} />
        </div>)}
      </div>)}
    </div>
  </div>;
}
