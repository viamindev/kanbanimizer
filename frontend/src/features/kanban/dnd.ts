import { KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors, type DndContextProps, type UniqueIdentifier } from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';

/** Мышь — после сдвига, палец — после удержания (чтобы работала прокрутка), клавиатура — пробел. */
export function useDndSensors() {
  return useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      // Enter оставляем для открытия карточки.
      keyboardCodes: { start: ['Space'], end: ['Space', 'Enter'], cancel: ['Escape'] },
    }),
  );
}

/** Озвучивание перетаскивания для скринридеров. */
export function dndAccessibility(nameOf: (id: UniqueIdentifier) => string | undefined): DndContextProps['accessibility'] {
  return {
    screenReaderInstructions: {
      draggable: 'Пробел — взять, стрелки — переместить, ещё раз пробел — положить, Escape — отменить.',
    },
    announcements: {
      onDragStart: ({ active }) => `Взято: ${nameOf(active.id)}`,
      onDragOver: ({ active, over }) => (over && over.id !== active.id ? `Рядом с: ${nameOf(over.id)}` : undefined),
      onDragEnd: ({ active, over }) => (over ? `${nameOf(active.id)}: перемещено` : 'Перемещение отменено'),
      onDragCancel: () => 'Перемещение отменено',
    },
  };
}
