import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { Pencil, Trash2, UserMinus, UserPlus } from 'lucide-react';
import { currentUser } from '@/shared/api/client';
import type { Card, ColumnWithCards } from '@/shared/api/types';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog';
import { Label } from '@/shared/ui/label';
import { ErrorAlert } from '@/shared/ui/page';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { Textarea } from '@/shared/ui/textarea';
import { AssigneeList } from './assignees';
import { cardPalette } from './card-colors';
import type { CardChanges } from './moves';

type Props = {
  card: Card | undefined;
  columns: ColumnWithCards[];
  canEdit: boolean;
  onClose: () => void;
  onMove: (cardId: string, columnId: string) => void;
  onUpdate: (cardId: string, changes: CardChanges) => Promise<unknown>;
  onAssign: (cardId: string, join: boolean) => void;
  onColor: (cardId: string, color: string) => void;
  onDelete: (cardId: string) => Promise<unknown>;
};

/** Карточка целиком: просмотр, правка, перенос в другую колонку без перетаскивания и удаление. */
export function CardDialog({ card, onClose, ...props }: Props) {
  return <Dialog open={card !== undefined} onOpenChange={onClose}>
    {/* key сбрасывает режим правки и подтверждение при переходе к другой карточке */}
    {card && <DialogContent className="max-h-[85svh] overflow-y-auto" aria-describedby={undefined}
      // В форме правки Escape закрывает только форму (см. keyDown), а не всё окно с несохранённым текстом
      onEscapeKeyDown={(event) => { if ((event.target as Element | null)?.closest?.('[data-card-editor]')) event.preventDefault(); }}>
      <CardBody key={card.id} card={card} {...props} />
    </DialogContent>}
  </Dialog>;
}

function CardBody({ card, columns, canEdit, onMove, onUpdate, onAssign, onColor, onDelete }: Omit<Props, 'card' | 'onClose'> & { card: Card }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const meId = currentUser()?.id;
  const isMine = card.assignees.some((user) => user.id === meId);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name')).trim();
    const description = String(data.get('description')).trim() || null;
    if (!name || saving) return;
    if (name === card.name && description === (card.description || null)) {
      setEditing(false);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onUpdate(card.id, { name, description });
      setEditing(false);
    } catch (e) {
      setError(e);
    }
    setSaving(false);
  }

  function keyDown(event: KeyboardEvent<HTMLFormElement>) {
    const target = event.target as HTMLTextAreaElement;
    // Enter в названии сохраняет, Shift+Enter и описание — перенос строки
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && target.name === 'name') {
      event.preventDefault();
      event.currentTarget.requestSubmit();
    }
    if (event.key === 'Escape') setEditing(false);
  }

  if (editing) {
    return <form data-card-editor className="grid gap-4" onSubmit={(event) => void save(event)} onKeyDown={keyDown}>
      <DialogHeader><DialogTitle>Изменить карточку</DialogTitle></DialogHeader>
      <div className="grid gap-2">
        <Label htmlFor="card-name">Название</Label>
        <Textarea id="card-name" name="name" defaultValue={card.name} required maxLength={200} rows={2} autoFocus
          className="min-h-0 resize-none" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="card-description">Описание</Label>
        <Textarea id="card-description" name="description" defaultValue={card.description ?? ''} maxLength={10_000} rows={6}
          placeholder="Подробности, ссылки, критерии готовности" />
      </div>
      <ErrorAlert error={error} />
      <DialogFooter>
        <Button type="button" variant="ghost" disabled={saving} onClick={() => setEditing(false)}>Отмена</Button>
        <Button disabled={saving}>{saving ? 'Сохраняю…' : 'Сохранить'}</Button>
      </DialogFooter>
    </form>;
  }

  return <>
    <DialogHeader><DialogTitle className="pr-6 text-left leading-snug wrap-anywhere">{card.name}</DialogTitle></DialogHeader>
    <div className="grid gap-2">
      <Label htmlFor="card-column">Колонка</Label>
      <Select value={card.columnId} disabled={!canEdit} onValueChange={(columnId) => onMove(card.id, columnId)}>
        <SelectTrigger id="card-column" className="w-full"><SelectValue /></SelectTrigger>
        <SelectContent>
          {columns.map((column) => <SelectItem key={column.id} value={column.id}>
            <span aria-hidden="true" className="size-3 rounded-[3px] ring-1 ring-black/10" style={{ backgroundColor: column.color }} />
            {column.name}
          </SelectItem>)}
        </SelectContent>
      </Select>
    </div>
    <div className="grid gap-2">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h3 className="text-sm font-medium">Исполнители</h3>
        {canEdit && (isMine
          ? <Button size="sm" variant="ghost" onClick={() => onAssign(card.id, false)}><UserMinus /> Отказаться</Button>
          : <Button size="sm" variant="outline" onClick={() => onAssign(card.id, true)}><UserPlus /> Взять себе</Button>)}
      </div>
      <AssigneeList assignees={card.assignees} meId={meId} />
    </div>
    {canEdit && <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-medium">Цвет</legend>
      <div className="flex flex-wrap gap-1">
        {cardPalette.map(({ value, name }) => <label key={value} title={name}
          className="grid size-8 cursor-pointer place-items-center rounded-full border-2 border-transparent has-checked:border-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50">
          <input className="sr-only" type="radio" name="card-color" value={value} aria-label={name}
            checked={card.backgroundColor.toUpperCase() === value} onChange={() => onColor(card.id, value)} />
          <span className="size-5.5 rounded-full ring-1 ring-black/15" style={{ backgroundColor: value }} />
        </label>)}
      </div>
    </fieldset>}
    <div className="grid gap-2 text-sm">
      <h3 className="font-medium">Описание</h3>
      {card.description
        ? <p className="leading-relaxed wrap-anywhere whitespace-pre-wrap">{card.description}</p>
        : <p className="text-muted-foreground">Без описания</p>}
    </div>
    {canEdit && <DialogFooter>
      <Button variant="ghost" className="text-destructive hover:bg-destructive/10! hover:text-destructive sm:mr-auto"
        onClick={() => setConfirmOpen(true)}>
        <Trash2 /> Удалить
      </Button>
      <Button variant="outline" onClick={() => setEditing(true)}><Pencil /> Изменить</Button>
    </DialogFooter>}
    <ConfirmDialog
      open={confirmOpen}
      onOpenChange={setConfirmOpen}
      title="Удалить карточку?"
      message={`Карточка «${card.name}» будет удалена без возможности восстановления.`}
      confirmLabel="Удалить"
      onConfirm={() => onDelete(card.id)}
    />
  </>;
}
