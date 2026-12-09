import { useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CircleCheck, Eye, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Kanban } from '@/features/kanban/Kanban';
import { BoardMenu } from '@/features/workspace/menus';
import { api } from '@/shared/api/client';
import { keys } from '@/shared/api/keys';
import { useAccess, useBoardContent, useProject, useSection } from '@/shared/api/queries';
import type { Board } from '@/shared/api/types';
import { describeError } from '@/shared/lib/errors';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { PageBar, PageError } from '@/shared/ui/page';
import { Skeleton } from '@/shared/ui/skeleton';

export function BoardPage() {
  const { boardId = '' } = useParams();
  const content = useBoardContent(boardId);
  const board = content.data?.board;
  const section = useSection(board?.sectionId);
  const project = useProject(section.data?.projectId);
  const access = useAccess(project.data);
  const canEdit = access.canEdit(board);
  const canEditCards = access.canEditCards;

  // Ошибка фонового обновления не должна прятать уже открытую доску.
  if (content.error && !content.data) return <PageError error={content.error} retry={() => void content.refetch()} />;

  return <>
    <PageBar title={board?.name ?? ''}
      crumbs={[
        ...(project.data ? [{ label: project.data.name, to: `/projects/${project.data.id}` }] : []),
        ...(section.data ? [{ label: section.data.name, to: `/sections/${section.data.id}` }] : []),
      ]}
      actions={board && <>
        {board.isCompleted && <Badge variant="secondary" className="text-success max-sm:hidden"><CircleCheck /> Завершена</Badge>}
        {!access.isPending && !canEditCards && <Badge variant="outline"><Eye /> Только просмотр</Badge>}
        {canEdit && <><CompleteButton board={board} /><BoardMenu board={board} /></>}
      </>} />
    {board?.description && <p className="line-clamp-2 shrink-0 px-4 pt-3 text-sm wrap-anywhere text-muted-foreground">{board.description}</p>}
    {content.data
      ? <Kanban key={boardId} content={content.data} canEdit={canEdit} canEditCards={canEditCards} />
      : <div className="flex gap-3 overflow-hidden p-4" role="status" aria-label="Загрузка доски">
        <Skeleton className="h-80 w-72 shrink-0" /><Skeleton className="h-56 w-72 shrink-0" /><Skeleton className="h-64 w-72 shrink-0" />
      </div>}
  </>;
}

function CompleteButton({ board }: { board: Board }) {
  const cache = useQueryClient();
  const toggle = useMutation({
    mutationFn: () => api(`/boards/${board.id}/toggle-completed`, 'POST'),
    onSuccess: async () => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: keys.boardContent(board.id) }),
        cache.invalidateQueries({ queryKey: keys.sectionBoards(board.sectionId) }),
      ]);
      toast.success(board.isCompleted ? 'Доска снова в работе' : 'Доска завершена');
    },
    onError: (error) => toast.error(describeError(error)),
  });
  return <Button variant="outline" size="sm" disabled={toggle.isPending} onClick={() => toggle.mutate()}>
    {board.isCompleted ? <RotateCcw /> : <CircleCheck />}
    <span className="max-sm:sr-only">{board.isCompleted ? 'Вернуть в работу' : 'Завершить'}</span>
  </Button>;
}
