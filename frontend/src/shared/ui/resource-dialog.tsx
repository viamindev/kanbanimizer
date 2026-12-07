import { useState, type FormEvent } from 'react';
import type { AccessScope } from '@/shared/api/types';
import { Button } from './button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './dialog';
import { Input } from './input';
import { Label } from './label';
import { ErrorAlert } from './page';
import { Switch } from './switch';
import { Textarea } from './textarea';

type Values = { name: string; description: string };
type ValuesWithAccess = Values & { accessScope: AccessScope };

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  hint?: string;
  submitLabel: string;
  initial?: { name: string; description: string | null; accessScope?: AccessScope };
} & (
  | { withAccess: true; onSubmit: (values: ValuesWithAccess) => Promise<unknown> }
  | { withAccess?: false; onSubmit: (values: Values) => Promise<unknown> }
);

/** Создание и правка проекта, секции, доски: название, описание и (для секции) доступ. */
export function ResourceDialog(props: Props) {
  const { open, onOpenChange, title, hint } = props;
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="sm:max-w-md" {...(hint ? {} : { 'aria-describedby': undefined })}>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        {hint && <DialogDescription>{hint}</DialogDescription>}
      </DialogHeader>
      <ResourceForm {...props} />
    </DialogContent>
  </Dialog>;
}

function ResourceForm(props: Props) {
  const { initial, submitLabel, onOpenChange } = props;
  const [restricted, setRestricted] = useState(initial?.accessScope === 'restricted');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const values = {
      name: String(data.get('name')).trim(),
      description: String(data.get('description')).trim(),
    };
    setBusy(true);
    setError(null);
    try {
      if (props.withAccess) await props.onSubmit({ ...values, accessScope: restricted ? 'restricted' : 'project' });
      else await props.onSubmit(values);
      onOpenChange(false);
    } catch (e) {
      setError(e);
    }
    setBusy(false);
  }

  return <form className="grid gap-5" onSubmit={submit}>
    <ErrorAlert error={error} />
    <div className="grid gap-2">
      <Label htmlFor="resource-name">Название</Label>
      <Input id="resource-name" name="name" defaultValue={initial?.name} required pattern=".*\S.*" maxLength={120} autoComplete="off" />
    </div>
    <div className="grid gap-2">
      <Label htmlFor="resource-description">Описание <span className="font-normal text-muted-foreground">(необязательно)</span></Label>
      <Textarea id="resource-description" name="description" defaultValue={initial?.description ?? ''} maxLength={2000} rows={3} />
    </div>
    {props.withAccess && <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
      <div className="grid gap-1">
        <Label htmlFor="resource-restricted">Закрытая секция</Label>
        <p id="resource-restricted-hint" className="text-sm text-muted-foreground">Её увидят только те, кому выдан доступ.</p>
      </div>
      <Switch id="resource-restricted" aria-describedby="resource-restricted-hint" checked={restricted} onCheckedChange={setRestricted} />
    </div>}
    <DialogFooter>
      <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Отмена</Button>
      <Button disabled={busy}>{busy ? 'Сохраняю…' : submitLabel}</Button>
    </DialogFooter>
  </form>;
}
