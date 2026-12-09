import type { Request, Response } from "express";
import { NotFoundError } from "@/utils/errors";
import { CreateColumnSchema, MoveColumnSchema } from "./columns.schema";
import * as columnsService from "./columns.service";
import {z} from 'zod';

export async function createColumnHandler(
    req: Request,
    res: Response
) {
    const board = req.board;
    if (!board) throw new NotFoundError("Board not found");

    const input = CreateColumnSchema.parse(req.body);

    const column = await columnsService.createColumn({
        boardId: board.id,
        name: input.name,
        color: input.color
    });

    return res.status(201).json({
        message: "Column created successfully",
        data: column
    })
}

export async function moveColumnHandler(req: Request, res: Response) {
    const board = req.board;
    if (!board) throw new NotFoundError("Board not found");

    const columnId = z.uuid().parse(req.params.columnId);
    const input = MoveColumnSchema.parse(req.body);

    const column = await columnsService.moveColumn({
        columnId,
        boardId: board.id,
        ...input,
    });

    return res.status(200).json({
        message: "Column moved successfully",
        data: column,
    });
}