import type { ColumnWithCards } from '@/shared/api/types';

type WithId = { id: string };

/** Соседи для позиции `index` в списке без самого элемента — так место задаёт бэкенд. */
export function neighbors(list: WithId[], id: string, index: number) {
  const others = list.filter((item) => item.id !== id);
  return { prevId: others[index - 1]?.id ?? null, nextId: others[index]?.id ?? null };
}

/** Переставить элемент на позицию `index` (считая без него самого). */
export function moveItem<T extends WithId>(list: T[], id: string, index: number): T[] {
  const item = list.find((entry) => entry.id === id);
  if (!item) return list;
  return list.filter((entry) => entry.id !== id).toSpliced(index, 0, item);
}

/** Переместить карточку в колонку `columnId` на позицию `index` (считая без неё самой). */
export function moveCard(columns: ColumnWithCards[], cardId: string, columnId: string, index: number): ColumnWithCards[] {
  const card = columns.flatMap((column) => column.cards).find((entry) => entry.id === cardId);
  if (!card) return columns;
  return columns.map((column) => {
    const cards = column.cards.filter((entry) => entry.id !== cardId);
    return Object.assign({}, column, {
      cards: column.id === columnId ? cards.toSpliced(index, 0, Object.assign({}, card, { columnId })) : cards,
    });
  });
}

/** Колонка по её id или по id лежащей в ней карточки. */
export function findColumn(columns: ColumnWithCards[], id: string) {
  return columns.find((column) => column.id === id || column.cards.some((card) => card.id === id));
}
