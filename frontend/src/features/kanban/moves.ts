import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, currentUser } from '@/shared/api/client';
import { keys } from '@/shared/api/keys';
import type { BoardContent, Card, ColumnWithCards } from '@/shared/api/types';
import { describeError } from '@/shared/lib/errors';
import { findColumn, moveCard, moveItem, neighbors } from './model';

export type CardChanges = { name: string; description: string | null };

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
    mutationFn: ({ path, body, method = 'POST' }: { path: string; body: unknown; previous: BoardContent; method?: string }) =>
      api(`/boards/${boardId}${path}`, method, body),
    onError: (error, { previous }) => {
      cache.setQueryData(key, previous);
      toast.error(describeError(error));
    },
    onSettled: syncWhenIdle,
  });

  // Удаление идёт в той же очереди, чтобы не обогнать перемещение этой же карточки.
  const removal = useMutation({
    mutationKey,
    scope: { id: `board-${boardId}` },
    mutationFn: (cardId: string) => api(`/boards/${boardId}/cards/${cardId}`, 'DELETE'),
    onSuccess: (_data, cardId) => {
      cache.setQueryData<BoardContent>(key, (old) => old && {
        ...old,
        columns: old.columns.map((column) => ({ ...column, cards: column.cards.filter((card) => card.id !== cardId) })),
      });
    },
    onSettled: syncWhenIdle,
  });

  const edit = useMutation({
    mutationKey,
    scope: { id: `board-${boardId}` },
    mutationFn: ({ cardId, changes }: { cardId: string; changes: CardChanges }) =>
      api<Card>(`/boards/${boardId}/cards/${cardId}`, 'PATCH', changes),
    onSuccess: (updated) => {
      cache.setQueryData<BoardContent>(key, (old) => old && {
        ...old,
        columns: old.columns.map((column) => ({
          ...column,
          cards: column.cards.map((card) => card.id === updated.id ? { ...card, name: updated.name, description: updated.description } : card),
        })),
      });
    },
    onSettled: syncWhenIdle,
  });

  /** Обновляем с сервера только после последнего запроса в очереди, иначе карточки «прыгают». */
  function syncWhenIdle() {
    if (cache.isMutating({ mutationKey }) === 1) return cache.invalidateQueries({ queryKey: key });
  }

  async function apply(columns: ColumnWithCards[], path: string, body: unknown, method?: string) {
    await cache.cancelQueries({ queryKey: key });
    const previous = cache.getQueryData<BoardContent>(key);
    if (!previous) return;
    cache.setQueryData<BoardContent>(key, { ...previous, columns });
    request.mutate({ path, body, previous, method });
  }

  return {
    remove: (cardId: string) => removal.mutateAsync(cardId),
    update: (cardId: string, changes: CardChanges) => edit.mutateAsync({ cardId, changes }),
    /** Взять карточку себе или отказаться от неё. Кэш меняем сразу, при ошибке откатываем. */
    async assign(columns: ColumnWithCards[], cardId: string, join: boolean) {
      const me = currentUser();
      if (!me?.id) return;
      const self = { id: me.id, username: me.username };
      const next = columns.map((column) => ({
        ...column,
        cards: column.cards.map((card) => card.id !== cardId ? card : {
          ...card,
          assignees: join ? [...card.assignees.filter((user) => user.id !== self.id), self] : card.assignees.filter((user) => user.id !== self.id),
        }),
      }));
      await apply(next, `/cards/${cardId}/assign`, undefined, join ? 'POST' : 'DELETE');
    },
    /** Цвет фона карточки. Кэш меняем сразу, при ошибке откатываем. */
    async color(columns: ColumnWithCards[], cardId: string, backgroundColor: string) {
      const next = columns.map((column) => ({
        ...column,
        cards: column.cards.map((card) => card.id === cardId ? { ...card, backgroundColor } : card),
      }));
      await apply(next, `/cards/${cardId}`, { backgroundColor }, 'PATCH');
    },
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
