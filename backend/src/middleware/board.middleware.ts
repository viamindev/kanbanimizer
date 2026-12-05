import type { NextFunction, Request, Response } from "express";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { boardsTable } from "@/db/schema/boards";
import { sectionsTable } from "@/db/schema/sections";
import {
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "@/utils/errors";
import { can } from "@/utils/permissions";

export async function loadBoardContext(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const boardId = z.uuid().parse(req.params.boardId);

  const [row] = await db
    .select({
      board: boardsTable,
      section: sectionsTable,
    })
    .from(boardsTable)
    .innerJoin(
      sectionsTable,
      eq(sectionsTable.id, boardsTable.sectionId),
    )
    .where(eq(boardsTable.id, boardId));

  if (!row) throw new NotFoundError("Board not found");

  req.board = row.board;
  req.section = row.section;
  next();
}

export function requireBoardPermission(
  action: "board:update" | "board:delete",
) {
  return (
    req: Request,
    _res: Response,
    next: NextFunction,
  ) => {
    const userId = req.user?.id;
    const membership = req.membership;
    const board = req.board;

    if (!userId) throw new UnauthorizedError();
    if (!membership) throw new ForbiddenError();
    if (!board) throw new NotFoundError("Board not found");

    if (
      !can(membership.role, action, {
        userId,
        resourceCreatedBy: board.createdByUserId,
      })
    ) {
      throw new ForbiddenError();
    }

    next();
  };
}