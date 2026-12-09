import { cn } from 'cn';
import type { Assignee } from '@/shared/api/types';
import { plural } from '@/shared/lib/plural';

const initials = (username: string) => username.slice(0, 2).toUpperCase();

/** Инициалы исполнителей на карточке: первые три и «+N» за остальных. */
export function AssigneeStack({ assignees, className }: { assignees: Assignee[]; className?: string }) {
  if (assignees.length === 0) return null;
  const shown = assignees.slice(0, 3);
  const rest = assignees.length - shown.length;
  const label = `Исполнители: ${assignees.map((user) => user.username).join(', ')}`;

  return <span role="img" aria-label={label} title={label} className={cn('flex -space-x-1', className)}>
    {shown.map((user) => <Bubble key={user.id}>{initials(user.username)}</Bubble>)}
    {rest > 0 && <Bubble>{`+${rest}`}</Bubble>}
  </span>;
}

function Bubble({ children }: { children: string }) {
  return <span aria-hidden="true"
    className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-[0.625rem] font-semibold text-muted-foreground ring-2 ring-card">
    {children}
  </span>;
}

/** Список исполнителей в окне карточки. */
export function AssigneeList({ assignees, meId }: { assignees: Assignee[]; meId: string | undefined }) {
  if (assignees.length === 0) return <p className="text-sm text-muted-foreground">Пока никто не взял</p>;
  return <ul aria-label={plural(assignees.length, ['исполнитель', 'исполнителя', 'исполнителей'])} className="flex flex-wrap gap-2">
    {assignees.map((user) => <li key={user.id} className="flex items-center gap-1.5 rounded-full border py-0.5 pr-2.5 pl-0.5 text-sm">
      <Bubble>{initials(user.username)}</Bubble>
      <span className="max-w-40 truncate">{user.username}</span>
      {user.id === meId && <span className="text-muted-foreground">(вы)</span>}
    </li>)}
  </ul>;
}
