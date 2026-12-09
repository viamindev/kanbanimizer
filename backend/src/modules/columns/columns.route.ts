import { Router } from "express";
import { requireBoardPermission } from "@/middleware/board.middleware";
import { requirePermission } from "@/middleware/permissions.middleware";
import * as columnsController from "./columns.controller";
import * as cardsController from "../cards/cards.controller";

const router = Router({ mergeParams: true });

router.post(
    "/",
    requireBoardPermission("board:update"),
    columnsController.createColumnHandler,
);

router.post(
    "/:columnId/move",
    requireBoardPermission("board:update"),
    columnsController.moveColumnHandler,
);

router.post(
    "/:columnId/cards",
    requirePermission("card:create"),
    cardsController.createCardHandler,
);

export default router;