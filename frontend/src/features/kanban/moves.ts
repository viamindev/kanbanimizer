import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '@/shared/api/client';
import { keys } from '@/shared/api/keys';
import type { BoardContent, ColumnWithCards } from '@/shared/api/types';
import { describeError } from '@/shared/lib/errors';
import { findColumn, moveCard, moveItem, neighbors } from './model';

/**
 * Перемещение колонок и карточек: сначала меняем кэш, потом шлём запрос.
 * Запросы одной доски идут по очереди (`scope`), поэтому можно двигать, не дожидаясь ответа.
 */
export function useKanbanMoves(boardId: string) {
  const cache = useQueryClient();
  const key = keys.boardContent(boardId);
  const mutationKey = ['move', boardId];

  const request = useMutation({
    mutationKey,
    scope: { id: `board-${boardId}` },
    mutationFn: ({ path, body }: { path: string; body: unknown; previous: BoardContent }) =>
      api(`/boards/${boardId}${path}`, 'POST', body),
    onError: (error, { previous }) => {
      cache.setQueryData(key, previous);
      toast.error(describeError(error));
    },
    onSettled: () => {
      // Обновляем с сервера только после последнего запроса в очереди, иначе карточки «прыгают».
      if (cache.isMutating({ mutationKey }) === 1) return cache.invalidateQueries({ queryKey: key });
    },
  });

  async function apply(columns: ColumnWithCards[], path: string, body: unknown) {
    await cache.cancelQueries({ queryKey: key });
    const previous = cache.getQueryData<BoardContent>(key);
    if (!previous) return;
    cache.setQueryData<BoardContent>(key, { ...previous, columns });
    request.mutate({ path, body, previous });
  }

  return {
    async card(columns: ColumnWithCards[], cardId: string, columnId: string, index: number) {
      const source = findColumn(columns, cardId);
      const target = findColumn(columns, columnId);
      if (!target) return;
      if (source === target && target.cards[index]?.id === cardId) return;
      const { prevId, nextId } = neighbors(target.cards, cardId, index);
      await apply(moveCard(columns, cardId, columnId, index), `/cards/${cardId}/move`, {
        targetColumnId: columnId, prevCardId: prevId, nextCardId: nextId,
      });
    },
    async column(columns: ColumnWithCards[], columnId: string, index: number) {
      if (columns[index]?.id === columnId) return;
      const { prevId, nextId } = neighbors(columns, columnId, index);
      await apply(moveItem(columns, columnId, index), `/columns/${columnId}/move`, {
        prevColumnId: prevId, nextColumnId: nextId,
      });
    },
  };
}
