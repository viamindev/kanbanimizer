import { Router } from "express";
import { requireAuth } from "@/middleware/auth.middleware";
import { requireMembership } from "@/middleware/membership.middleware";
import { requirePermission } from "@/middleware/permissions.middleware";
import { requireSectionAccess } from "@/middleware/section.middleware";
import { loadBoardContext, requireBoardPermission } from "@/middleware/board.middleware";
import * as boardsController from "./boards.controller";
import * as columnsController from "../columns/column.controller";
import * as cardsController from "../cards/cards.controller";

const router = Router();

router.use(
  "/:boardId",
  requireAuth,
  loadBoardContext,
  requireMembership((req) => req.section?.projectId),
  requireSectionAccess,
);

router.get(
  "/:boardId/content",
  requirePermission("board:read"),
  boardsController.getBoardContentHandler
)

router.post(
  "/:boardId/columns",
  requireBoardPermission("board:update"),
  columnsController.createColumnHandler
)

router.post(
  "/:boardId/columns/:columnId/move",
  requireBoardPermission("board:update"),
  columnsController.moveColumnHandler
)

router.post(
  "/:boardId/columns/:columnId/cards",
  requireBoardPermission("board:update"),
  cardsController.createCardHandler
)

router.post(
  "/:boardId/cards/:cardId/move",
  requireBoardPermission("board:update"),
  cardsController.moveCardHandler
)

router.post(
  "/:boardId/move",
  requireBoardPermission("board:update"),
  boardsController.moveBoardHandler
)

router.get(
  "/:boardId",
  requirePermission("board:read"),
  boardsController.getBoardByIdHandler,
);

router.patch(
  "/:boardId",
  requireBoardPermission("board:update"),
  boardsController.updateBoardHandler,
);

router.delete(
  "/:boardId",
  requireBoardPermission("board:delete"),
  boardsController.deleteBoardHandler,
);

router.post(
  "/:boardId/toggle-completed",
  requireBoardPermission("board:update"),
  boardsController.toggleBoardCompletedHandler,
);

export default router;