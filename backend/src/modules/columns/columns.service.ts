import { db } from "@/db"
import { eq, and, sql, max, inArray } from "drizzle-orm"
import { columnsTable } from "@/db/schema/columns"
import { NotFoundError } from "@/utils/errors";

const POSITION_STEP = 1000.0;
const POSITION_MIN_DIFF = 1e-9;

type ColumnCreateInput = {
    boardId: string,
    name: string,
    color?: string
}

type MoveColumnInput = {
    columnId: string,
    boardId: string,
    prevColumnId?: string | null,
    nextColumnId?: string | null
}

export async function createColumn({
    boardId,
    name,
    color
}: ColumnCreateInput) {
    return db.transaction(async (tx) => {
        const [row] = await tx
            .select({ maxPos: max(columnsTable.position) })
            .from(columnsTable)
            .where(eq(columnsTable.boardId, boardId));

        const nextPosition = (row?.maxPos ?? 0) + POSITION_STEP;

        const [columnInput] = await tx
            .insert(columnsTable)
            .values({
                boardId,
                name,
                color,
                position: nextPosition
            })
            .returning();
        return columnInput;
    })
}

export async function moveColumn({
    columnId,
    boardId,
    prevColumnId,
    nextColumnId
}: MoveColumnInput) {
    return db.transaction(async (tx) => {
        let newPosition: number;
        let needsRebalance = false;

        if (!prevColumnId && !nextColumnId) newPosition = POSITION_STEP;

        else if (!prevColumnId && nextColumnId) {
            const [nextColumn] = await tx
                .select({ position: columnsTable.position })
                .from(columnsTable)
                .where(and(eq(columnsTable.id, nextColumnId), eq(columnsTable.boardId, boardId)));

            if (!nextColumn) throw new NotFoundError("Next column not found");

            newPosition = nextColumn.position / 2;

            if (newPosition < POSITION_MIN_DIFF) needsRebalance = true;
        }

        else if (prevColumnId && !nextColumnId) {
            const [prevColumn] = await tx
                .select({ position: columnsTable.position })
                .from(columnsTable)
                .where(and(eq(columnsTable.id, prevColumnId), eq(columnsTable.boardId, boardId)));

            if (!prevColumn) throw new Error("Prev column not found");

            newPosition = prevColumn.position + POSITION_STEP;
        }

        else {
            const neighbors = await tx
                .select({ id: columnsTable.id, position: columnsTable.position })
                .from(columnsTable)
                .where(and(inArray(columnsTable.id, [prevColumnId!, nextColumnId!]),
                    eq(columnsTable.boardId, boardId)
                ));

            const prevColumn = neighbors.find((b) => b.id === prevColumnId);
            const nextColumn = neighbors.find((b) => b.id === nextColumnId);

            if (!prevColumn || !nextColumn) throw new Error("Neighbor columns not found");

            newPosition = (prevColumn.position + nextColumn.position) / 2;

            if (Math.abs(nextColumn.position - prevColumn.position) < POSITION_MIN_DIFF) {
                needsRebalance = true;
            }
        }

        const [updatedColumn] = await tx
            .update(columnsTable)
            .set({ position: newPosition })
            .where(and(eq(columnsTable.id, columnId), eq(columnsTable.boardId, boardId)))
            .returning()

        if (!updatedColumn) throw new Error("Column not found");

        if (!needsRebalance) return updatedColumn;

        await tx.execute(sql`
                            WITH ranked AS (
                            SELECT id, ROW_NUMBER() OVER (ORDER BY position ASC, id ASC) * ${POSITION_STEP} AS new_pos 
                            FROM ${columnsTable}
                            WHERE ${columnsTable.boardId} = ${boardId}
                        )
                        UPDATE ${columnsTable}
                        SET position = ranked.new_pos
                        FROM ranked
                        WHERE ${columnsTable.id} = ranked.id
                    `)


        const [rebalancedBoard] = await tx
            .select()
            .from(columnsTable)
            .where(eq(columnsTable.id, columnId))

        return rebalancedBoard
    })
}