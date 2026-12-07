import type { Request, Response } from "express";
import { z } from "zod";
import { NotFoundError, UnauthorizedError } from "@/utils/errors";
import { CreateCardSchema, MoveCardSchema } from "./cards.schema";
import * as cardsService from "./cards.service";

export async function createCardHandler(req: Request, res: Response) {
    const userId = req.user?.id;
    if (!userId) throw new UnauthorizedError();

    const board = req.board;
    if (!board) throw new NotFoundError("Board not found");

    const columnId = z.uuid().parse(req.params.columnId);
    const input = CreateCardSchema.parse(req.body);

    const card = await cardsService.createCard({
        boardId: board.id,
        columnId,
        createdByUserId: userId,
        ...input,
    });

    return res.status(201).json({
        message: "Card created successfully",
        data: card,
    });
}

export async function moveCardHandler(req: Request, res: Response) {
    const board = req.board;
    if (!board) throw new NotFoundError("Board not found");

    const cardId = z.uuid().parse(req.params.cardId);
    const input = MoveCardSchema.parse(req.body);

    const card = await cardsService.moveCard({
        boardId: board.id,
        cardId,
        ...input,
    });

    return res.status(200).json({
        message: "Card moved successfully",
        data: card,
    });
}