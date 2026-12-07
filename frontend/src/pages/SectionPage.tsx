import { Link, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { closestCenter, DndContext, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Plus, SquareKanban } from 'lucide-react';
import { toast } from 'sonner';
import { dndAccessibility, useDndSensors } from '@/features/kanban/dnd';
import { moveItem, neighbors } from '@/features/kanban/model';
import { CreateBoard } from '@/features/workspace/create';
import { SectionMenu } from '@/features/workspace/menus';
import { api } from '@/shared/api/client';
import { keys } from '@/shared/api/keys';
import { useAccess, useBoards, useProject, useSection } from '@/shared/api/queries';
import type { Board } from '@/shared/api/types';
import { describeError } from '@/shared/lib/errors';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Empty, ErrorAlert, PageBar, PageBody, PageError } from '@/shared/ui/page';
import { Skeleton } from '@/shared/ui/skeleton';

export function SectionPage() {
  const { sectionId = '' } = useParams();
  const section = useSection(sectionId);
  const project = useProject(section.data?.projectId);
  const boards = useBoards(sectionId);
  const access = useAccess(project.data);

  if (section.error) return <PageError error={section.error} retry={() => void section.refetch()} />;

  const create = <CreateBoard sectionId={sectionId}>
    {(open) => <Button size="sm" onClick={open}><Plus /> Доска</Button>}
  </CreateBoard>;

  return <>
    <PageBar title={section.data?.name ?? ''}
      crumbs={project.data ? [{ label: project.data.name, to: `/projects/${project.data.id}` }] : []}
      actions={<>
        {access.canCreateBoard && create}
        {section.data && access.canEdit(section.data) && <SectionMenu section={section.data} canManageAccess={access.isOwner} />}
      </>} />
    <PageBody>
      {section.data?.description && <p className="max-w-prose wrap-anywhere whitespace-pre-line text-muted-foreground">{section.data.description}</p>}
      <ErrorAlert error={boards.error} />
      {boards.isPending && <div className="grid gap-2"><Skeleton className="h-16" /><Skeleton className="h-16" /></div>}
      {boards.data?.length === 0 && <Empty icon={<SquareKanban />} title="Досок пока нет" action={access.canCreateBoard && create}>
        На доске будут колонки и карточки с задачами.
      </Empty>}
      {boards.data && boards.data.length > 0 && <BoardList sectionId={sectionId} boards={boards.data} canMove={access.canEdit} />}
    </PageBody>
  </>;
}

function BoardList({ sectionId, boards, canMove }: { sectionId: string; boards: Board[]; canMove: (board: Board) => boolean }) {
  const cache = useQueryClient();
  const sensors = useDndSensors();
  const key = keys.sectionBoards(sectionId);

  const move = useMutation({
    scope: { id: `section-${sectionId}` },
    mutationFn: ({ boardId, prevId, nextId }: { boardId: string; prevId: string | null; nextId: string | null }) =>
      api(`/boards/${boardId}/move`, 'POST', { prevBoardId: prevId, nextBoardId: nextId }),
    onError: (error) => toast.error(describeError(error)),
    onSettled: () => cache.invalidateQueries({ queryKey: key }),
  });

  function dragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const boardId = String(active.id);
    const index = boards.findIndex((board) => board.id === over.id);
    const { prevId, nextId } = neighbors(boards, boardId, index);
    cache.setQueryData<Board[]>(key, moveItem(boards, boardId, index));
    move.mutate({ boardId, prevId, nextId });
  }

  return <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={dragEnd}
    accessibility={dndAccessibility((id) => boards.find((board) => board.id === id)?.name)}>
    <SortableContext items={boards} strategy={verticalListSortingStrategy}>
      <ul className="grid gap-2">
        {boards.map((board) => <BoardRow key={board.id} board={board} movable={boards.length > 1 && canMove(board)} />)}
      </ul>
    </SortableContext>
  </DndContext>;
}

function BoardRow({ board, movable }: { board: Board; movable: boolean }) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: board.id,
    disabled: { draggable: !movable },
  });
  return <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }}
    className={`flex items-center gap-1 rounded-lg border bg-card pr-4 ${isDragging ? 'relative z-10 shadow-lg' : ''} ${movable ? 'pl-1' : 'pl-4'}`}>
    {movable && <Button ref={setActivatorNodeRef} {...attributes} {...listeners} variant="ghost" size="icon"
      className="cursor-grab touch-none text-muted-foreground active:cursor-grabbing" aria-label={`Переместить доску «${board.name}»`}>
      <GripVertical />
    </Button>}
    <Link to={`/boards/${board.id}`} className="group grid min-w-0 flex-1 gap-0.5 rounded-md py-3.5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
      <span className="truncate font-medium group-hover:underline">{board.name}</span>
      {board.description && <span className="truncate text-sm text-muted-foreground">{board.description}</span>}
    </Link>
    {board.isCompleted && <Badge variant="secondary" className="text-success">Завершена</Badge>}
  </li>;
}
