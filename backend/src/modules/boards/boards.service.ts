import { db } from "@/db"
import { asc, eq, and, sql, max, inArray } from "drizzle-orm"
import { boardsTable } from "@/db/schema/boards"
import { columnsTable } from "@/db/schema/columns";
import { cardsTable } from "@/db/schema/cards";
import { cardMembersTable } from "@/db/schema/cardMembers";
import { usersTable } from "@/db/schema/users";

const POSITION_STEP = 1000.0;
const POSITION_MIN_DIFF = 1e-9;

type BoardInputCreate = {
    createdByUserId: string,
    sectionId: string,
    name: string,
    description?: string | null,
    backgroundColor?: string,
    textColor?: string,
    icon?: string
}

type MoveBoardInput = {
    boardId: string,
    sectionId: string,
    prevBoardId?: string | null,
    nextBoardId?: string | null
}

type UpdateBoardInput = {
    boardId: string,
    sectionId: string,
    input: {
        name?: string,
        description?: string
    }
}

type SectionBoardsInput = {
    sectionId: string;
}

type DeleteBoardInput = {
    boardId: string,
    sectionId: string
}

type GetBoardByIdInput = {
    sectionId: string,
    boardId: string
}

type Assignee = { id: string, username: string }

export async function createBoard({
    sectionId,
    createdByUserId,
    name,
    description,
    backgroundColor,
    textColor,
    icon
}: BoardInputCreate) {
    return db.transaction(async (tx) => {
        const [row] = await tx
            .select({ maxPos: max(boardsTable.position) })
            .from(boardsTable)
            .where(eq(boardsTable.sectionId, sectionId));

        const nextPosition = (row?.maxPos ?? 0) + POSITION_STEP;

        const [boardInput] = await tx
            .insert(boardsTable)
            .values({
                sectionId,
                createdByUserId,
                name,
                description,
                position: nextPosition,
                backgroundColor,
                textColor,
                icon
            })
            .returning();
        return boardInput;
    })
}

export async function moveBoard({
    boardId,
    sectionId,
    prevBoardId,
    nextBoardId
}: MoveBoardInput) {
    return db.transaction(async (tx) => {
        let newPosition: number;
        let needsRebalance = false;

        //Если секция пустая
        if (!prevBoardId && !nextBoardId) {
            newPosition = POSITION_STEP;
        }

        //Вставка в самый верх
        else if (!prevBoardId && nextBoardId) {
            const [nextBoard] = await tx
                .select({ position: boardsTable.position })
                .from(boardsTable)
                .where(and(eq(boardsTable.id, nextBoardId), eq(boardsTable.sectionId, sectionId)));

            if (!nextBoard) throw new Error("Next board not found");

            newPosition = nextBoard.position / 2.0;
            if (newPosition < POSITION_MIN_DIFF) needsRebalance = true;
        }

        else if (prevBoardId && !nextBoardId) {
            const [prevBoard] = await tx
                .select({ position: boardsTable.position })
                .from(boardsTable)
                .where(and(eq(boardsTable.id, prevBoardId), eq(boardsTable.sectionId, sectionId)));

            if (!prevBoard) throw new Error("Prev board not found");

            newPosition = prevBoard.position + POSITION_STEP;
        }

        else {
            const neighbors = await tx
                .select({ id: boardsTable.id, position: boardsTable.position })
                .from(boardsTable)
                .where(and(inArray(boardsTable.id, [prevBoardId!, nextBoardId!]),
                    eq(boardsTable.sectionId, sectionId)
                ));

            const prevBoard = neighbors.find((b) => b.id === prevBoardId);
            const nextBoard = neighbors.find((b) => b.id === nextBoardId);

            if (!prevBoard || !nextBoard) {
                throw new Error("Neighbor boards not found");
            }

            newPosition = (prevBoard.position + nextBoard.position) / 2.0;

            if (Math.abs(nextBoard.position - prevBoard.position) < POSITION_MIN_DIFF) {
                needsRebalance = true;
            }
        }

        const [updatedBoard] = await tx
            .update(boardsTable)
            .set({ position: newPosition })
            .where(and(eq(boardsTable.id, boardId), eq(boardsTable.sectionId, sectionId)))
            .returning()

        if (!updatedBoard) throw new Error("Board not found");

        if (!needsRebalance) return updatedBoard;

        await tx.execute(sql`
                    WITH ranked AS (
                    SELECT id, ROW_NUMBER() OVER (ORDER BY position ASC, id ASC) * ${POSITION_STEP} AS new_pos 
                    FROM ${boardsTable}
                    WHERE ${boardsTable.sectionId} = ${sectionId}
                )
                UPDATE ${boardsTable}
                SET position = ranked.new_pos
                FROM ranked
                WHERE ${boardsTable.id} = ranked.id
            `)


        const [rebalancedBoard] = await tx
            .select()
            .from(boardsTable)
            .where(eq(boardsTable.id, boardId))

        return rebalancedBoard
    })
}

export async function updateBoard({ boardId, sectionId, input }: UpdateBoardInput) {
    const [updatedBoard] = await db
        .update(boardsTable)
        .set(input)
        .where(
            and(
                eq(boardsTable.sectionId, sectionId),
                eq(boardsTable.id, boardId)
            )
        )
        .returning();

    return updatedBoard
}

export async function getSectionBoards({
    sectionId
}: SectionBoardsInput) {
    return db
        .select()
        .from(boardsTable)
        .where(eq(boardsTable.sectionId, sectionId))
        .orderBy(asc(boardsTable.position), asc(boardsTable.id));
}

export async function deleteBoard({ boardId, sectionId }: DeleteBoardInput) {
    const [deletedBoard] = await db
        .delete(boardsTable)
        .where(and(eq(boardsTable.id, boardId), eq(boardsTable.sectionId, sectionId)))
        .returning();

    return deletedBoard;
}

export async function toggleBoardCompleted({
    boardId,
    sectionId
}: {
    boardId: string,
    sectionId: string
}) {
    const [boardInput] = await db
        .update(boardsTable)
        .set({ isCompleted: sql`NOT ${boardsTable.isCompleted}` })
        .where(
            and(
                eq(boardsTable.id, boardId),
                eq(boardsTable.sectionId, sectionId)
            )
        )
        .returning()

    return boardInput;
}

export async function getBoardById({ boardId, sectionId }: GetBoardByIdInput) {

    const [boardInput] = await db
        .select()
        .from(boardsTable)
        .where(
            and(
                eq(boardsTable.sectionId, sectionId),
                eq(boardsTable.id, boardId)
            )
        )

    return boardInput;
}

export async function getBoardContent(boardId: string) {

    const [columns, rows, assignees] = await Promise.all([
        db.select()
            .from(columnsTable)
            .where(eq(columnsTable.boardId, boardId))
            .orderBy(asc(columnsTable.position), asc(columnsTable.id)),
        db.select({ card: cardsTable })
            .from(cardsTable)
            .innerJoin(columnsTable, eq(columnsTable.id, cardsTable.columnId))
            .where(eq(columnsTable.boardId, boardId))
            .orderBy(asc(cardsTable.position), asc(cardsTable.id)),
        db.select({
            cardId: cardMembersTable.cardId,
            id: usersTable.id,
            username: usersTable.username
        })
            .from(cardMembersTable)
            .innerJoin(cardsTable, eq(cardsTable.id, cardMembersTable.cardId))
            .innerJoin(columnsTable, eq(columnsTable.id, cardsTable.columnId))
            .innerJoin(usersTable, eq(usersTable.id, cardMembersTable.userId))
            .where(eq(columnsTable.boardId, boardId))
            .orderBy(asc(cardMembersTable.assignedAt)),
    ]);

    const byCard = new Map<string, Assignee[]>();
    for (const { cardId, ...user } of assignees) {
        const list = byCard.get(cardId);
        if (list) list.push(user);
        else byCard.set(cardId, [user]);
    }

    const byColumn = new Map<string, (typeof rows[number]["card"] & { assignees: Assignee[] })[]>();
    for (const { card } of rows) {
        const withAssignees = { ...card, assignees: byCard.get(card.id) ?? [] };
        const list = byColumn.get(card.columnId);
        if (list) list.push(withAssignees);
        else byColumn.set(card.columnId, [withAssignees]);
    }

    return columns.map((column) =>
        Object.assign(column, { cards: byColumn.get(column.id) ?? [] })
    )
}
