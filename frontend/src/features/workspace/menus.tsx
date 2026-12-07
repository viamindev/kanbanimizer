import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Ellipsis, KeyRound, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { SectionMembersDialog } from '@/features/members/MembersDialog';
import { api } from '@/shared/api/client';
import { keys } from '@/shared/api/keys';
import type { Board, Project, Section } from '@/shared/api/types';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { ResourceDialog } from '@/shared/ui/resource-dialog';

function ActionsMenu({ label, onEdit, onDelete, children }: {
  label: string;
  onEdit: () => void;
  onDelete: () => void;
  children?: ReactNode;
}) {
  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button variant="ghost" size="icon" aria-label={label}><Ellipsis /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="min-w-44">
      <DropdownMenuItem onSelect={onEdit}><Pencil /> Изменить</DropdownMenuItem>
      {children}
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="destructive" onSelect={onDelete}><Trash2 /> Удалить</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>;
}

export function ProjectMenu({ project }: { project: Project }) {
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null);
  const navigate = useNavigate();
  const cache = useQueryClient();
  const close = () => setDialog(null);
  const path = `/projects/${project.id}`;
  return <>
    <ActionsMenu label="Действия с проектом" onEdit={() => setDialog('edit')} onDelete={() => setDialog('delete')} />
    <ResourceDialog open={dialog === 'edit'} onOpenChange={close} title="Изменить проект" submitLabel="Сохранить" initial={project}
      onSubmit={async (values) => {
        await api(path, 'PATCH', values);
        await Promise.all([
          cache.invalidateQueries({ queryKey: keys.project(project.id), exact: true }),
          cache.invalidateQueries({ queryKey: keys.projects }),
        ]);
      }} />
    <ConfirmDialog open={dialog === 'delete'} onOpenChange={close} title={`Удалить проект «${project.name}»?`}
      message="Вместе с ним удалятся все секции, доски и карточки. Вернуть их не получится." confirmLabel="Удалить проект"
      onConfirm={async () => {
        await api(path, 'DELETE');
        navigate('/projects');
        await cache.invalidateQueries({ queryKey: keys.projects });
        toast.success('Проект удалён');
      }} />
  </>;
}

export function SectionMenu({ section, canManageAccess }: { section: Section; canManageAccess: boolean }) {
  const [dialog, setDialog] = useState<'edit' | 'access' | 'delete' | null>(null);
  const navigate = useNavigate();
  const cache = useQueryClient();
  const close = () => setDialog(null);
  const path = `/sections/${section.id}`;
  const refresh = () => Promise.all([
    cache.invalidateQueries({ queryKey: keys.section(section.id), exact: true }),
    cache.invalidateQueries({ queryKey: keys.projectSections(section.projectId) }),
  ]);
  return <>
    <ActionsMenu label={`Действия с секцией «${section.name}»`} onEdit={() => setDialog('edit')} onDelete={() => setDialog('delete')}>
      {canManageAccess && section.accessScope === 'restricted' && <DropdownMenuItem onSelect={() => setDialog('access')}>
        <KeyRound /> Доступ
      </DropdownMenuItem>}
    </ActionsMenu>
    <ResourceDialog withAccess open={dialog === 'edit'} onOpenChange={close} title="Изменить секцию" submitLabel="Сохранить" initial={section}
      onSubmit={async (values) => {
        await api(path, 'PATCH', values);
        await refresh();
      }} />
    <SectionMembersDialog section={section} open={dialog === 'access'} onOpenChange={close} />
    <ConfirmDialog open={dialog === 'delete'} onOpenChange={close} title={`Удалить секцию «${section.name}»?`}
      message="Вместе с ней удалятся все её доски и карточки. Вернуть их не получится." confirmLabel="Удалить секцию"
      onConfirm={async () => {
        await api(path, 'DELETE');
        navigate(`/projects/${section.projectId}`);
        await cache.invalidateQueries({ queryKey: keys.projectSections(section.projectId) });
        toast.success('Секция удалена');
      }} />
  </>;
}

export function BoardMenu({ board }: { board: Board }) {
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null);
  const navigate = useNavigate();
  const cache = useQueryClient();
  const close = () => setDialog(null);
  const path = `/boards/${board.id}`;
  return <>
    <ActionsMenu label="Действия с доской" onEdit={() => setDialog('edit')} onDelete={() => setDialog('delete')} />
    <ResourceDialog open={dialog === 'edit'} onOpenChange={close} title="Изменить доску" submitLabel="Сохранить" initial={board}
      onSubmit={async (values) => {
        await api(path, 'PATCH', values);
        await Promise.all([
          cache.invalidateQueries({ queryKey: keys.boardContent(board.id) }),
          cache.invalidateQueries({ queryKey: keys.sectionBoards(board.sectionId) }),
        ]);
      }} />
    <ConfirmDialog open={dialog === 'delete'} onOpenChange={close} title={`Удалить доску «${board.name}»?`}
      message="Колонки и карточки удалятся вместе с ней. Вернуть их не получится." confirmLabel="Удалить доску"
      onConfirm={async () => {
        await api(path, 'DELETE');
        navigate(`/sections/${board.sectionId}`);
        await cache.invalidateQueries({ queryKey: keys.sectionBoards(board.sectionId) });
        toast.success('Доска удалена');
      }} />
  </>;
}
