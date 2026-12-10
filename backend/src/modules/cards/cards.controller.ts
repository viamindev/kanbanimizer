import type { Request, Response } from "express";
import { z } from "zod";
import { NotFoundError, UnauthorizedError } from "@/utils/errors";
import { CreateCardSchema, MoveCardSchema, UpdateCardSchema } from "./cards.schema";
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

export async function deleteCardHandler(req: Request, res: Response) {
    const board = req.board;
    if (!board) throw new NotFoundError("Board not found");

    const cardId = z.uuid().parse(req.params.cardId);

    const card = await cardsService.deleteCard({boardId: board.id, cardId});

    if(!card) throw new NotFoundError("Card not found");

    return res.status(200).json({
        message: "Card deleted successfully",
        data: card
    })
}

export async function updateCardHandler(req: Request, res: Response) {
    const board = req.board;
    if (!board) throw new NotFoundError("Board not found");

    const cardId = z.uuid().parse(req.params.cardId);
    const input = UpdateCardSchema.parse(req.body);

    const card = await cardsService.updateCard({
        boardId: board.id,
        cardId: cardId,
        input
    });

    if(!card) throw new NotFoundError("Card not found");

    return res.status(200).json({
        message: "Card updated successfully",
        data: card
    })
}

export async function assignUserHandler(req: Request, res: Response) {
    const userId = req.user?.id;
    if(!userId) throw new UnauthorizedError();

    const boardId = req.board?.id;
    if (!boardId) throw new NotFoundError("Board not found");

    const cardId = z.uuid().parse(req.params.cardId);

    const cardMember = await cardsService.assignUser({ boardId, cardId, userId});

    return res.status(200).json({
        message: "User assigned successfully",
        data: cardMember
    })
}

export async function unassignUserHandler(req: Request, res: Response) {
    const userId = req.user?.id;
    if (!userId) throw new UnauthorizedError();

    const boardId = req.board?.id;
    if (!boardId) throw new NotFoundError("Board not found");

    const cardId = z.uuid().parse(req.params.cardId);

    const result = await cardsService.unassignUser({ boardId, cardId, userId });

    return res.status(200).json({
        message: "User unassigned sucessfully",
        data: result
    })
}