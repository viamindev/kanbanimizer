import type { Card, ColumnWithCards } from '@/shared/api/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/shared/ui/dialog';
import { Label } from '@/shared/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';

/** Карточка целиком. Здесь же её можно перенести в другую колонку без перетаскивания. */
export function CardDialog({ card, columns, canEdit, onClose, onMove }: {
  card: Card | undefined;
  columns: ColumnWithCards[];
  canEdit: boolean;
  onClose: () => void;
  onMove: (cardId: string, columnId: string) => void;
}) {
  return <Dialog open={card !== undefined} onOpenChange={onClose}>
    {card && <DialogContent className="max-h-[85svh] overflow-y-auto" aria-describedby={undefined}>
      <DialogHeader><DialogTitle className="pr-6 text-left leading-snug wrap-anywhere">{card.title}</DialogTitle></DialogHeader>
      <div className="grid gap-2">
        <Label htmlFor="card-column">Колонка</Label>
        <Select value={card.columnId} disabled={!canEdit} onValueChange={(columnId) => onMove(card.id, columnId)}>
          <SelectTrigger id="card-column" className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            {columns.map((column) => <SelectItem key={column.id} value={column.id}>
              <span aria-hidden="true" className="size-3 rounded-[3px] ring-1 ring-black/10" style={{ backgroundColor: column.color }} />
              {column.name}
            </SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-2 text-sm">
        <h3 className="font-medium">Описание</h3>
        {card.description
          ? <p className="leading-relaxed wrap-anywhere whitespace-pre-wrap">{card.description}</p>
          : <p className="text-muted-foreground">Без описания</p>}
      </div>
    </DialogContent>}
  </Dialog>;
}
