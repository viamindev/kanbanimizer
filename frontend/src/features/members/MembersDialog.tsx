import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { UserMinus } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/shared/api/client';
import { keys } from '@/shared/api/keys';
import type { Member, Section } from '@/shared/api/types';
import { Avatar, AvatarFallback } from '@/shared/ui/avatar';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/shared/ui/dialog';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { ErrorAlert } from '@/shared/ui/page';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { Skeleton } from '@/shared/ui/skeleton';

const roleNames = { owner: 'Владелец', member: 'Участник', viewer: 'Наблюдатель' } as const;

type DialogProps = { open: boolean; onOpenChange: (open: boolean) => void };

/** Участники проекта. Приглашать и удалять может только владелец. */
export function ProjectMembersDialog({ projectId, canManage, ...dialog }: DialogProps & { projectId: string; canManage: boolean }) {
  const path = `/projects/${projectId}/members`;
  const queryKey = keys.projectMembers(projectId);
  const cache = useQueryClient();
  const members = useQuery({ queryKey, queryFn: () => api<Member[]>(path), enabled: dialog.open });
  const [removing, setRemoving] = useState<Member | null>(null);

  return <Dialog {...dialog}>
    <DialogContent className="max-h-[85svh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Участники проекта</DialogTitle>
        <DialogDescription>Участник создаёт доски и меняет свои. Наблюдатель только смотрит.</DialogDescription>
      </DialogHeader>
      {canManage && <InviteForm path={path} queryKey={queryKey} withRole />}
      <MemberList query={members} onRemove={canManage ? setRemoving : undefined} />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => { if (!open) setRemoving(null); }}
        title={`Удалить ${removing?.username ?? ''} из проекта?`}
        message="Доступ к секциям и доскам проекта пропадёт сразу."
        confirmLabel="Удалить из проекта"
        onConfirm={async () => {
          await api(`${path}/${removing?.id}`, 'DELETE');
          await cache.invalidateQueries({ queryKey });
          toast.success('Участник удалён');
        }}
      />
    </DialogContent>
  </Dialog>;
}

/** Доступ к закрытой секции: выдаётся участникам проекта по email. */
export function SectionMembersDialog({ section, ...dialog }: DialogProps & { section: Section }) {
  const path = `/sections/${section.id}/members`;
  const queryKey = keys.sectionMembers(section.id);
  const members = useQuery({ queryKey, queryFn: () => api<Member[]>(path), enabled: dialog.open });
  const candidates = useQuery({
    queryKey: keys.projectMembers(section.projectId),
    queryFn: () => api<Member[]>(`/projects/${section.projectId}/members`),
    enabled: dialog.open,
  });
  const granted = new Set(members.data?.map((member) => member.id));

  return <Dialog {...dialog}>
    <DialogContent className="max-h-[85svh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Доступ к секции</DialogTitle>
        <DialogDescription>Доступ можно выдать тому, кто уже состоит в проекте.</DialogDescription>
      </DialogHeader>
      <InviteForm path={path} queryKey={queryKey}
        suggestions={candidates.data?.filter((member) => member.role !== 'owner' && !granted.has(member.id))} />
      <MemberList query={members} />
    </DialogContent>
  </Dialog>;
}

function InviteForm({ path, queryKey, withRole = false, suggestions }: {
  path: string;
  queryKey: readonly string[];
  withRole?: boolean;
  suggestions?: Member[];
}) {
  const cache = useQueryClient();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError(null);
    try {
      await api(path, 'POST', Object.fromEntries(new FormData(form)));
      form.reset();
      toast.success('Доступ выдан');
      await cache.invalidateQueries({ queryKey });
    } catch (e) {
      setError(e);
    }
    setBusy(false);
  }

  return <form className="grid gap-2" onSubmit={submit}>
    <ErrorAlert error={error} raw />
    <Label htmlFor="invite-email">Email</Label>
    <div className="flex flex-wrap gap-2">
      <Input id="invite-email" className="min-w-40 flex-1" name="email" type="email" required autoComplete="off"
        list={suggestions && 'invite-suggestions'} />
      {suggestions && <datalist id="invite-suggestions">
        {suggestions.map((member) => <option key={member.id} value={member.email}>{member.username}</option>)}
      </datalist>}
      {withRole && <Select name="role" defaultValue="member">
        <SelectTrigger aria-label="Роль"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="member">{roleNames.member}</SelectItem>
          <SelectItem value="viewer">{roleNames.viewer}</SelectItem>
        </SelectContent>
      </Select>}
      <Button disabled={busy}>{busy ? 'Добавляю…' : 'Добавить'}</Button>
    </div>
  </form>;
}

function MemberList({ query, onRemove }: {
  query: { data: Member[] | undefined; isPending: boolean; error: unknown };
  onRemove?: (member: Member) => void;
}) {
  return <>
    <ErrorAlert error={query.error} />
    {query.isPending && <div className="grid gap-3"><Skeleton className="h-9" /><Skeleton className="h-9" /></div>}
    {query.data?.length === 0 && <p className="text-sm text-muted-foreground">Доступ пока никому не выдан.</p>}
    <ul className="-my-1 divide-y">
      {query.data?.map((member) => <li key={member.id} className="flex items-center gap-3 py-2.5">
        <Avatar className="size-8"><AvatarFallback>{member.username.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
        <div className="min-w-0 flex-1 text-sm leading-tight">
          <p className="truncate font-medium">{member.username}</p>
          <p className="truncate text-muted-foreground">{member.email}</p>
        </div>
        <Badge variant="secondary">{roleNames[member.role]}</Badge>
        {onRemove && (member.role === 'owner'
          ? <span className="size-8" />
          : <Button variant="ghost" size="icon-sm" aria-label={`Удалить ${member.username} из проекта`} onClick={() => onRemove(member)}>
            <UserMinus />
          </Button>)}
      </li>)}
    </ul>
  </>;
}
