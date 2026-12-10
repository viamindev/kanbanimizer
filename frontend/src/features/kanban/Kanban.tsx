import { useRef, useState, type ComponentProps, type CSSProperties } from 'react';
import {
  closestCenter, DndContext, DragOverlay, getFirstCollision, MeasuringStrategy, pointerWithin, rectIntersection,
  type CollisionDetection, type DragEndEvent, type DragOverEvent, type DragStartEvent,
} from '@dnd-kit/core';
import { horizontalListSortingStrategy, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from 'cn';
import { GripVertical, TextAlignStart } from 'lucide-react';
import type { BoardContent, Card, ColumnWithCards } from '@/shared/api/types';
import { plural } from '@/shared/lib/plural';
import { Button } from '@/shared/ui/button';
import { AssigneeStack } from './assignees';
import { DEFAULT_CARD_COLOR } from './card-colors';
import { CardDialog } from './CardDialog';
import { AddCard, AddColumn } from './composers';
import { dndAccessibility, useDndSensors } from './dnd';
import { findColumn, moveCard, moveItem } from './model';
import { useKanbanMoves } from './moves';

/** canEdit — колонки (только автор доски и владелец), canEditCards — карточки (ещё и участники). */
export function Kanban({ content, canEdit, canEditCards }: { content: BoardContent; canEdit: boolean; canEditCards: boolean }) {
  const boardId = content.board.id;
  const moves = useKanbanMoves(boardId);
  const sensors = useDndSensors();
  /** Раскладка во время перетаскивания; вне его показываем данные сервера. */
  const [draft, setDraft] = useState<ColumnWithCards[] | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [openCardId, setOpenCardId] = useState<string | null>(null);
  const lastOver = useRef<string | null>(null);

  const columns = draft ?? content.columns;
  const allCards = columns.flatMap((column) => column.cards);
  const activeCard = allCards.find((card) => card.id === activeId);
  const activeColumn = columns.find((column) => column.id === activeId);
  const openCard = allCards.find((card) => card.id === openCardId);

  const detectCollision: CollisionDetection = (args) => {
    const columnIds = new Set(columns.map((column) => column.id));
    const within = (ids: Set<string>) => args.droppableContainers.filter((entry) => ids.has(String(entry.id)));

    if (columnIds.has(String(args.active.id))) {
      return closestCenter({ ...args, droppableContainers: within(columnIds) });
    }
    // Карточка: сначала колонка под курсором, затем ближайшая карточка внутри неё.
    const pointer = pointerWithin(args);
    const hit = getFirstCollision(pointer.length > 0 ? pointer : rectIntersection(args), 'id');
    if (hit !== null) {
      let over = String(hit);
      const column = findColumn(columns, over);
      if (column && column.cards.length > 0) {
        const nearest = closestCenter({ ...args, droppableContainers: within(new Set(column.cards.map((card) => card.id))) });
        over = String(nearest[0]?.id ?? over);
      }
      lastOver.current = over;
    }
    return lastOver.current === null ? [] : [{ id: lastOver.current }];
  };

  function dragStart({ active }: DragStartEvent) {
    lastOver.current = null;
    setActiveId(String(active.id));
    setDraft(content.columns);
  }

  function dragOver({ active, over }: DragOverEvent) {
    const cardId = String(active.id);
    if (!over || columns.some((column) => column.id === cardId)) return;
    const overId = String(over.id);
    const source = findColumn(columns, cardId);
    const target = findColumn(columns, overId);
    if (!source || !target || source === target) return;

    const overIndex = target.cards.findIndex((card) => card.id === overId);
    const top = active.rect.current.translated?.top ?? 0;
    const below = top > over.rect.top + over.rect.height / 2;
    setDraft(moveCard(columns, cardId, target.id, overIndex < 0 ? target.cards.length : overIndex + (below ? 1 : 0)));
  }

  async function dragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    const id = String(active.id);
    const overId = over ? String(over.id) : null;

    if (overId !== null && columns.some((column) => column.id === id)) {
      const index = columns.findIndex((column) => column.id === overId);
      if (index >= 0) {
        setDraft(moveItem(columns, id, index));
        await moves.column(content.columns, id, index);
      }
    } else if (overId !== null) {
      const target = findColumn(columns, id);
      if (target) {
        const own = target.cards.findIndex((card) => card.id === id);
        const hovered = target.cards.findIndex((card) => card.id === overId);
        const index = hovered < 0 ? own : hovered;
        setDraft(moveCard(columns, id, target.id, index));
        await moves.card(content.columns, id, target.id, index);
      }
    }
    setDraft(null);
  }

  function dragCancel() {
    setActiveId(null);
    setDraft(null);
  }

  const nameOf = (id: string | number) =>
    allCards.find((card) => card.id === id)?.name ?? columns.find((column) => column.id === id)?.name;

  return <>
    <DndContext
      sensors={sensors}
      collisionDetection={detectCollision}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      accessibility={dndAccessibility(nameOf)}
      onDragStart={dragStart}
      onDragOver={dragOver}
      onDragEnd={(event) => void dragEnd(event)}
      onDragCancel={dragCancel}
    >
      <div className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden">
        <ol aria-label="Колонки" className="flex h-full w-max items-start gap-3 p-4">
          <SortableContext items={columns} strategy={horizontalListSortingStrategy}>
            {columns.map((column) => <Column key={column.id} column={column} boardId={boardId} canEdit={canEdit} canEditCards={canEditCards} onOpenCard={setOpenCardId} />)}
          </SortableContext>
          {canEdit && <li className="w-[min(18rem,82vw)] shrink-0"><AddColumn boardId={boardId} /></li>}
          {!canEdit && columns.length === 0 && <li className="text-sm text-muted-foreground">На доске пока нет колонок.</li>}
        </ol>
      </div>
      <DragOverlay>
        {activeCard && <CardFace card={activeCard} className="rotate-2 cursor-grabbing shadow-xl" />}
        {activeColumn && <div style={columnStyle(activeColumn)} className={cn(columnClass, 'cursor-grabbing shadow-xl')}>
          <ColumnTitle column={activeColumn} />
          <ul className="grid gap-2">{activeColumn.cards.slice(0, 6).map((card) => <li key={card.id}><CardFace card={card} /></li>)}</ul>
        </div>}
      </DragOverlay>
    </DndContext>
    <CardDialog
      card={openCard}
      columns={content.columns}
      canEdit={canEditCards}
      onClose={() => setOpenCardId(null)}
      onUpdate={moves.update}
      onAssign={(cardId, join) => void moves.assign(content.columns, cardId, join)}
      onColor={(cardId, color) => void moves.color(content.columns, cardId, color)}
      onDelete={moves.remove}
      onMove={(cardId, columnId) => {
        const target = content.columns.find((column) => column.id === columnId);
        void moves.card(content.columns, cardId, columnId, target?.cards.length ?? 0);
      }}
    />
  </>;
}

const columnClass = 'flex max-h-full w-[min(18rem,82vw)] shrink-0 flex-col gap-2 rounded-xl p-2 bg-[color-mix(in_oklab,var(--column)_14%,var(--muted))] dark:bg-[color-mix(in_oklab,var(--column)_9%,var(--muted))]';
const columnStyle = (column: ColumnWithCards) => ({ '--column': column.color }) as CSSProperties;

function ColumnTitle({ column }: { column: ColumnWithCards }) {
  return <h2 className="flex min-w-0 flex-1 items-center gap-2 px-1.5 py-1.5 text-sm font-semibold">
    <span aria-hidden="true" className="size-3 shrink-0 rounded-[3px] bg-(--column) ring-1 ring-black/10" />
    <span className="truncate" title={column.name}>{column.name}</span>
    <span className="font-normal text-foreground/65 tabular-nums" aria-label={plural(column.cards.length, ['карточка', 'карточки', 'карточек'])}>
      {column.cards.length}
    </span>
  </h2>;
}

function Column({ column, boardId, canEdit, canEditCards, onOpenCard }: {
  column: ColumnWithCards;
  boardId: string;
  canEdit: boolean;
  canEditCards: boolean;
  onOpenCard: (cardId: string) => void;
}) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: column.id,
    // Двигать колонку нельзя, но бросать в неё карточки можно
    disabled: { draggable: !canEdit, droppable: false },
  });
  return <li ref={setNodeRef} style={{ ...columnStyle(column), transform: CSS.Translate.toString(transform), transition }}
    className={cn(columnClass, isDragging && 'opacity-40')}>
    <div className={cn('flex items-center', canEdit && 'cursor-grab')} {...(canEdit ? listeners : {})}>
      <ColumnTitle column={column} />
      {canEdit && <Button ref={setActivatorNodeRef} {...attributes} variant="ghost" size="icon-sm"
        className="cursor-grab text-foreground/50 hover:bg-foreground/5!" aria-label={`Переместить колонку «${column.name}»`}>
        <GripVertical />
      </Button>}
    </div>
    <SortableContext items={column.cards} strategy={verticalListSortingStrategy}>
      <ul aria-label={`Карточки: ${column.name}`} className="-m-1 flex min-h-3 flex-col gap-2 overflow-y-auto p-1">
        {column.cards.map((card) => <SortableCard key={card.id} card={card} canEdit={canEditCards} onOpen={() => onOpenCard(card.id)} />)}
      </ul>
    </SortableContext>
    {canEditCards && <AddCard boardId={boardId} columnId={column.id} columnName={column.name} />}
  </li>;
}

function SortableCard({ card, canEdit, onOpen }: { card: Card; canEdit: boolean; onOpen: () => void }) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: card.id, disabled: !canEdit });
  return <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={cn(isDragging && 'opacity-30')}>
    <CardFace card={card} onClick={onOpen} {...(canEdit ? { ...attributes, ...listeners } : {})} />
  </li>;
}

/** Стандартные белый фон и чёрный текст из БД подстраиваем под тему, заданные вручную — оставляем. */
function cardColors(card: Card): CSSProperties | undefined {
  const isDefault = card.backgroundColor.toUpperCase() === DEFAULT_CARD_COLOR && card.textColor === '#000000';
  return isDefault ? undefined : { backgroundColor: card.backgroundColor, color: card.textColor };
}

function CardFace({ card, className, ...props }: { card: Card } & ComponentProps<'button'>) {
  return <button type="button" style={cardColors(card)} {...props}
    className={cn('grid w-full gap-1.5 rounded-lg border bg-card p-3 text-left text-sm text-card-foreground shadow-xs transition-[border-color,box-shadow] outline-none select-none hover:border-foreground/30 focus-visible:ring-[3px] focus-visible:ring-ring/50', className)}>
    <span className="leading-snug wrap-anywhere">{card.name}</span>
    {(card.description || card.assignees.length > 0) && <span className="flex min-h-6 items-center justify-between gap-2">
      {card.description ? <TextAlignStart className="size-4 opacity-60" aria-label="Есть описание" /> : <span />}
      <AssigneeStack assignees={card.assignees} />
    </span>}
  </button>;
}
