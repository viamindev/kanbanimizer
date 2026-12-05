import { db } from "@/db"
import { asc, eq, and, sql } from "drizzle-orm"
import { boardsTable } from "@/db/schema/boards"

type BoardInputCreate = {
    createdByUserId: string,
    sectionId: string,
    name: string,
    description?: string | null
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
}: BoardInputCreate) {
    const [board] = await db
        .insert(boardsTable)
        .values({
            sectionId,
            createdByUserId,
            name,
            description
        })
        .returning();
    return board;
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
        .orderBy(asc(boardsTable.createdAt), asc(boardsTable.id));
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
