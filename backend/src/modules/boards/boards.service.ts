import { db } from "@/db"
import { asc, eq, and, sql, max, inArray } from "drizzle-orm"
import { boardsTable } from "@/db/schema/boards"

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
    targetSectionId: string,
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

type getBoardByIdInput = {
    sectionId: string,
    boardId: string
}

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

        const [board] = await tx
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
        return board;
    })
}

export async function moveBoard({
    boardId,
    targetSectionId,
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
                .where(and(eq(boardsTable.id, nextBoardId), eq(boardsTable.sectionId, targetSectionId)));

            if (!nextBoard) throw new Error("Next board not found");

            newPosition = nextBoard.position / 2.0;
            if (newPosition < POSITION_MIN_DIFF) needsRebalance = true;
        }

        else if (prevBoardId && !nextBoardId) {
            const [prevBoard] = await tx
                .select({ position: boardsTable.position })
                .from(boardsTable)
                .where(and(eq(boardsTable.id, prevBoardId), eq(boardsTable.sectionId, targetSectionId)));

            if (!prevBoard) throw new Error("Prev board not found");

            newPosition = prevBoard.position + POSITION_STEP;
        }

        else {
            const neighbors = await tx
                .select({ id: boardsTable.id, position: boardsTable.position })
                .from(boardsTable)
                .where(and(inArray(boardsTable.id, [prevBoardId!, nextBoardId!]),
                    eq(boardsTable.sectionId, targetSectionId)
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
            .set({
                sectionId: targetSectionId,
                position: newPosition,
            })
            .where(eq(boardsTable.id, boardId))
            .returning()

        if (!updatedBoard) throw new Error("Board not found");

        if (!needsRebalance) return updatedBoard;

        await tx.execute(sql`
                    WITH ranked AS (
                    SELECT id, ROW_NUMBER() OVER (ORDER BY position ASC, id ASC) * ${POSITION_STEP} AS new_pos 
                    FROM ${boardsTable}
                    WHERE ${boardsTable.sectionId} = ${targetSectionId}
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
    const [board] = await db
        .update(boardsTable)
        .set({ isCompleted: sql`NOT ${boardsTable.isCompleted}` })
        .where(
            and(
                eq(boardsTable.id, boardId),
                eq(boardsTable.sectionId, sectionId)
            )
        )
        .returning()

    return board;
}

export async function getBoardById({ boardId, sectionId }: getBoardByIdInput) {

    const [board] = await db
        .select()
        .from(boardsTable)
        .where(
            and(
                eq(boardsTable.sectionId, sectionId),
                eq(boardsTable.id, boardId)
            )
        )

    return board
}
