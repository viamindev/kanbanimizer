import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { keys } from '@/shared/api/keys';
import type { Board, Project, Section } from '@/shared/api/types';
import { ResourceDialog } from '@/shared/ui/resource-dialog';

/** `children` рисует кнопку, открывающую диалог. */
type Trigger = { children: (open: () => void) => ReactNode };

export function CreateProject({ children }: Trigger) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const cache = useQueryClient();
  return <>
    {children(() => setOpen(true))}
    <ResourceDialog open={open} onOpenChange={setOpen} title="Новый проект" submitLabel="Создать проект"
      hint="Проект объединяет людей, секции и доски."
      onSubmit={async (values) => {
        const project = await api<Project>('/projects', 'POST', values);
        await cache.invalidateQueries({ queryKey: keys.projects });
        navigate(`/projects/${project.id}`);
      }} />
  </>;
}

export function CreateSection({ projectId, children }: Trigger & { projectId: string }) {
  const [open, setOpen] = useState(false);
  const cache = useQueryClient();
  return <>
    {children(() => setOpen(true))}
    <ResourceDialog withAccess open={open} onOpenChange={setOpen} title="Новая секция" submitLabel="Создать секцию"
      hint="Секция группирует доски: по команде, этапу или направлению."
      onSubmit={async (values) => {
        await api<Section>(`/projects/${projectId}/sections`, 'POST', values);
        await cache.invalidateQueries({ queryKey: keys.projectSections(projectId) });
      }} />
  </>;
}

export function CreateBoard({ sectionId, children }: Trigger & { sectionId: string }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const cache = useQueryClient();
  return <>
    {children(() => setOpen(true))}
    <ResourceDialog open={open} onOpenChange={setOpen} title="Новая доска" submitLabel="Создать доску"
      onSubmit={async (values) => {
        const board = await api<Board>(`/sections/${sectionId}/boards`, 'POST', values);
        await cache.invalidateQueries({ queryKey: keys.sectionBoards(sectionId) });
        navigate(`/boards/${board.id}`);
      }} />
  </>;
}
