import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { api } from '@/shared/api/client';
import { keys } from '@/shared/api/keys';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { ErrorAlert } from '@/shared/ui/page';
import { Textarea } from '@/shared/ui/textarea';

function useCreate(boardId: string, path: string) {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, string>) => api(`/boards/${boardId}${path}`, 'POST', body),
    onSuccess: () => cache.invalidateQueries({ queryKey: keys.boardContent(boardId) }),
  });
}

/** Форма остаётся открытой после добавления: карточки обычно заводят пачкой. */
export function AddCard({ boardId, columnId, columnName }: { boardId: string; columnId: string; columnName: string }) {
  const [open, setOpen] = useState(false);
  const create = useCreate(boardId, `/columns/${columnId}/cards`);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get('title')).trim();
    if (!title || create.isPending) return;
    create.mutate({ title, description: String(data.get('description')).trim() }, {
      onSuccess: () => {
        form.reset();
        form.querySelector('textarea')?.focus();
      },
    });
  }

  function keyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === 'Escape') setOpen(false);
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && (event.target as HTMLElement).tagName === 'TEXTAREA'
      && (event.target as HTMLTextAreaElement).name === 'title') {
      event.preventDefault();
      event.currentTarget.requestSubmit();
    }
  }

  if (!open) {
    return <Button variant="ghost" className="w-full justify-start text-foreground/70 hover:bg-foreground/5!"
      aria-label={`Добавить карточку в «${columnName}»`} onClick={() => { create.reset(); setOpen(true); }}>
      <Plus /> Карточка
    </Button>;
  }
  return <form className="grid gap-2" onSubmit={submit} onKeyDown={keyDown}>
    <ErrorAlert error={create.error} />
    <Textarea name="title" aria-label="Заголовок карточки" placeholder="Что нужно сделать?" required maxLength={200} rows={2} autoFocus
      className="min-h-0 resize-none bg-card dark:bg-card" />
    <Textarea name="description" aria-label="Описание карточки" placeholder="Описание (необязательно)" maxLength={10_000} rows={2}
      className="min-h-0 resize-none bg-card dark:bg-card" />
    <div className="flex gap-2">
      <Button size="sm" disabled={create.isPending}>Добавить</Button>
      <Button size="sm" type="button" variant="ghost" onClick={() => setOpen(false)}>Закрыть</Button>
    </div>
  </form>;
}

const palette = [
  { value: '#ffe100', name: 'Жёлтый' },
  { value: '#ff9f43', name: 'Оранжевый' },
  { value: '#f2637e', name: 'Розовый' },
  { value: '#a779e9', name: 'Фиолетовый' },
  { value: '#4d9df7', name: 'Синий' },
  { value: '#34b87c', name: 'Зелёный' },
  { value: '#9a9ca5', name: 'Серый' },
];

export function AddColumn({ boardId }: { boardId: string }) {
  const [open, setOpen] = useState(false);
  const create = useCreate(boardId, '/columns');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('name')).trim();
    if (!name || create.isPending) return;
    create.mutate({ name, color: String(data.get('color')) }, {
      onSuccess: () => {
        form.reset();
        const input = form.querySelector('input');
        input?.focus();
        form.scrollIntoView({ inline: 'end', block: 'nearest' });
      },
    });
  }

  if (!open) {
    return <Button variant="outline" className="h-11 w-full justify-start border-dashed text-muted-foreground shadow-none"
      onClick={() => { create.reset(); setOpen(true); }}>
      <Plus /> Колонка
    </Button>;
  }
  return <form className="grid gap-3 rounded-xl border bg-background p-3" onSubmit={submit}
    onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }}>
    <ErrorAlert error={create.error} />
    <Input name="name" aria-label="Название колонки" placeholder="Название колонки" required maxLength={120} autoComplete="off" autoFocus />
    <fieldset className="flex justify-between">
      <legend className="sr-only">Цвет колонки</legend>
      {palette.map(({ value, name }, index) => <label key={value} title={name}
        className="grid size-8 cursor-pointer place-items-center rounded-full border-2 border-transparent has-checked:border-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50">
        <input className="sr-only" type="radio" name="color" value={value} defaultChecked={index === 0} aria-label={name} />
        <span className="size-5.5 rounded-full" style={{ backgroundColor: value }} />
      </label>)}
    </fieldset>
    <div className="flex gap-2">
      <Button size="sm" disabled={create.isPending}>Добавить</Button>
      <Button size="sm" type="button" variant="ghost" onClick={() => setOpen(false)}>Закрыть</Button>
    </div>
  </form>;
}
