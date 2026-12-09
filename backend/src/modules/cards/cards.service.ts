import { db } from "@/db";
import { and, eq, inArray, max, sql } from "drizzle-orm";
import { cardsTable } from "@/db/schema/cards";
import { columnsTable } from "@/db/schema/columns";
import { NotFoundError } from "@/utils/errors";
import { cardMembersTable } from "@/db/schema/cardMembers";

const POSITION_STEP = 1000.0;
const POSITION_MIN_DIFF = 1e-9;

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

type CreateCardInput = {
    boardId: string,
    columnId: string,
    createdByUserId: string,
    name: string,
    description?: string | null,
    backgroundColor?: string,
    textColor?: string,
};

type MoveCardInput = {
    boardId: string,
    cardId: string,
    targetColumnId: string,
    prevCardId?: string | null,
    nextCardId?: string | null,
};

type DeleteCardInput = {
    boardId: string,
    cardId: string
}

type UpdateCardInput = {
    boardId: string,
    cardId: string,
    input: {
        name?: string,
        description?: string | null
    }
}

type AssignUserInput = {
    boardId: string,
    cardId: string
    userId: string,
}

async function assertColumnInBoard(tx: Tx, columnId: string, boardId: string) {
    const [column] = await tx
        .select({ id: columnsTable.id })
        .from(columnsTable)
        .where(and(eq(columnsTable.id, columnId), eq(columnsTable.boardId, boardId)));

    if (!column) throw new NotFoundError("Column not found");
}

export async function createCard({ boardId, columnId, ...input }: CreateCardInput) {
    return db.transaction(async (tx) => {
        await assertColumnInBoard(tx, columnId, boardId);

        const [row] = await tx
            .select({ maxPos: max(cardsTable.position) })
            .from(cardsTable)
            .where(eq(cardsTable.columnId, columnId));

        const [card] = await tx
            .insert(cardsTable)
            .values({
                columnId,
                ...input,
                position: (row?.maxPos ?? 0) + POSITION_STEP,
            })
            .returning();

        return card;
    });
}

export async function moveCard({
    boardId,
    cardId,
    targetColumnId,
    prevCardId,
    nextCardId,
}: MoveCardInput) {
    return db.transaction(async (tx) => {
        await assertColumnInBoard(tx, targetColumnId, boardId);

        // карточка должна лежать в колонке этой же доски
        const [current] = await tx
            .select({ id: cardsTable.id })
            .from(cardsTable)
            .innerJoin(columnsTable, eq(columnsTable.id, cardsTable.columnId))
            .where(and(eq(cardsTable.id, cardId), eq(columnsTable.boardId, boardId)));

        if (!current) throw new NotFoundError("Card not found");

        const neighborIds = [prevCardId, nextCardId].filter((id): id is string => !!id);
        const neighbors = neighborIds.length === 0 ? [] : await tx
            .select({ id: cardsTable.id, position: cardsTable.position })
            .from(cardsTable)
            .where(and(
                inArray(cardsTable.id, neighborIds),
                eq(cardsTable.columnId, targetColumnId),
            ));

        const prev = neighbors.find((c) => c.id === prevCardId);
        const next = neighbors.find((c) => c.id === nextCardId);

        if (prevCardId && !prev) throw new NotFoundError("Prev card not found");
        if (nextCardId && !next) throw new NotFoundError("Next card not found");

        let newPosition: number;
        let needsRebalance = false;

        if (!prev && !next) {
            newPosition = POSITION_STEP;
        } else if (!prev && next) {
            newPosition = next.position / 2;
            needsRebalance = newPosition < POSITION_MIN_DIFF;
        } else if (prev && !next) {
            newPosition = prev.position + POSITION_STEP;
        } else {
            newPosition = (prev!.position + next!.position) / 2;
            needsRebalance = Math.abs(next!.position - prev!.position) < POSITION_MIN_DIFF;
        }

        const [updated] = await tx
            .update(cardsTable)
            .set({ columnId: targetColumnId, position: newPosition })
            .where(eq(cardsTable.id, cardId))
            .returning();

        if (!updated) throw new NotFoundError("Card not found");
        if (!needsRebalance) return updated;

        await tx.execute(sql`
            WITH ranked AS (
                SELECT id, ROW_NUMBER() OVER (ORDER BY position ASC, id ASC) * ${POSITION_STEP} AS new_pos
                FROM ${cardsTable}
                WHERE ${cardsTable.columnId} = ${targetColumnId}
            )
            UPDATE ${cardsTable}
            SET position = ranked.new_pos
            FROM ranked
            WHERE ${cardsTable.id} = ranked.id
        `);

        const [rebalanced] = await tx
            .select()
            .from(cardsTable)
            .where(eq(cardsTable.id, cardId));

        return rebalanced;
    });
}

export async function deleteCard({
    boardId,
    cardId
}: DeleteCardInput) {
    const boardColumns = db
        .select({ id: columnsTable.id })
        .from(columnsTable)
        .where(eq(columnsTable.boardId, boardId));

    const [deletedCard] = await db
        .delete(cardsTable)
        .where(
            and(
                eq(cardsTable.id, cardId),
                inArray(cardsTable.columnId, boardColumns)
            )
        )
        .returning();

    return deletedCard;
}

export async function updateCard({
    boardId,
    cardId,
    input
}: UpdateCardInput) {
    const boardColumn = db
        .select({ id: columnsTable.id })
        .from(columnsTable)
        .where(eq(columnsTable.boardId, boardId));

    const [updatedCard] = await db
        .update(cardsTable)
        .set(input)
        .where(
            and(
                eq(cardsTable.id, cardId),
                inArray(cardsTable.columnId, boardColumn)
            )
        )
        .returning()

    return updatedCard;
}

export async function assignUser({
    boardId,
    cardId,
    userId
}: AssignUserInput) {
    const [card] = await db
        .select({ id: cardsTable.id })
        .from(cardsTable)
        .innerJoin(columnsTable, eq(columnsTable.id, cardsTable.columnId))
        .where(and(eq(cardsTable.id, cardId), eq(columnsTable.boardId, boardId)));

    if (!card) throw new NotFoundError("Card not found");

    await db
        .insert(cardMembersTable)
        .values({ cardId, userId })
        .onConflictDoNothing();

    return { cardId, userId };
}

export async function unassignUser({
    boardId,
    cardId,
    userId
}: AssignUserInput) {
    const [card] = await db
        .select({ id: cardsTable.id })
        .from(cardsTable)
        .innerJoin(columnsTable, eq(columnsTable.id, cardsTable.columnId))
        .where(and(eq(cardsTable.id, cardId), eq(columnsTable.boardId, boardId)));

    if (!card) throw new NotFoundError("Card not found");

    await db
        .delete(cardMembersTable)
        .where(and(
            eq(cardMembersTable.cardId, cardId),
            eq(cardMembersTable.userId, userId),
        ));

    return { cardId, userId };
}