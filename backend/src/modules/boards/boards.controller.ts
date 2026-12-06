import type { Request, Response } from "express";
import { NotFoundError, UnauthorizedError } from "@/utils/errors";
import { CreateBoardSchema, UpdateBoardSchema, MoveBoardSchema } from "./boards.schema";
import * as boardsService from "./boards.service";
import { db } from "@/db";
import { sectionsTable } from "@/db/schema/sections";
import { eq } from "drizzle-orm";
import { assertSectionAccess } from "@/middleware/section.middleware";

function getLoadedSection(req: Request) {
  if (!req.section) throw new NotFoundError("Section not found");
  return req.section;
}

function getLoadedBoard(req: Request) {
  if (!req.board) throw new NotFoundError("Board not found");
  return req.board;
}

export async function createBoardHandler(
  req: Request,
  res: Response,
) {
  const userId = req.user?.id;
  if (!userId) throw new UnauthorizedError();

  const section = getLoadedSection(req);
  const input = CreateBoardSchema.parse(req.body);

  const board = await boardsService.createBoard({
    sectionId: section.id,
    createdByUserId: userId,
    name: input.name,
    description: input.description,
  });

  return res.status(201).json({
    message: "Board created successfully",
    data: board,
  });
}

export async function moveBoardHandler(
  req: Request,
  res: Response
) {
  const { id: boardId } = getLoadedBoard(req);
  // const { targetSectionId, prevBoardId, nextBoardId } = MoveBoardSchema.parse(req.body);
  const input = MoveBoardSchema.parse(req.body);

  const [targetSection] = await db
    .select()
    .from(sectionsTable)
    .where(eq(sectionsTable.id, input.targetSectionId))
    .limit(1)

  await assertSectionAccess(req, targetSection);

  const board = await boardsService.moveBoard({boardId, ...input});

  return res.status(200).json({
    message: "Board move successfully",
    data: board
  })
}

export async function getBoardsHandler(
  req: Request,
  res: Response,
) {
  const section = getLoadedSection(req);

  const boards = await boardsService.getSectionBoards({
    sectionId: section.id,
  });

  return res.status(200).json({
    message: "Boards retrieved successfully",
    data: boards,
  });
}

export async function getBoardByIdHandler(
  req: Request,
  res: Response,
) {
  return res.status(200).json({
    message: "Board retrieved successfully",
    data: getLoadedBoard(req),
  });
}

export async function updateBoardHandler(
  req: Request,
  res: Response,
) {
  const currentBoard = getLoadedBoard(req);
  const input = UpdateBoardSchema.parse(req.body);

  const board = await boardsService.updateBoard({
    boardId: currentBoard.id,
    sectionId: currentBoard.sectionId,
    input,
  });

  if (!board) throw new NotFoundError("Board not found");

  return res.status(200).json({
    message: "Board updated successfully",
    data: board,
  });
}

export async function deleteBoardHandler(
  req: Request,
  res: Response,
) {
  const currentBoard = getLoadedBoard(req);

  const board = await boardsService.deleteBoard({
    boardId: currentBoard.id,
    sectionId: currentBoard.sectionId,
  });

  if (!board) throw new NotFoundError("Board not found");

  return res.status(200).json({
    message: "Board deleted successfully",
    data: board,
  });
}

export async function toggleBoardCompletedHandler(
  req: Request,
  res: Response,
) {
  const currentBoard = getLoadedBoard(req);

  const board = await boardsService.toggleBoardCompleted({
    boardId: currentBoard.id,
    sectionId: currentBoard.sectionId,
  });

  if (!board) throw new NotFoundError("Board not found");

  return res.status(200).json({
    message: "Board completion toggled",
    data: board,
  });
}