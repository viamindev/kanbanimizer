import { Router } from "express";
import { requireAuth } from "@/middleware/auth.middleware";
import { requireMembership } from "@/middleware/membership.middleware";
import { requirePermission } from "@/middleware/permissions.middleware";
import { requireSectionAccess } from "@/middleware/section.middleware";
import { loadBoardContext, requireBoardPermission } from "@/middleware/board.middleware";
import * as boardsController from "./boards.controller";
import columnsRouter from "../columns/columns.route";
import cardsRouter from "../cards/cards.route";

const router = Router();

router.use(
  "/:boardId",
  requireAuth,
  loadBoardContext,
  requireMembership((req) => req.section?.projectId),
  requireSectionAccess,
);

router.use("/:boardId/columns", columnsRouter);
router.use("/:boardId/cards", cardsRouter);

router.get(
  "/:boardId/content",
  requirePermission("board:read"),
  boardsController.getBoardContentHandler,
);

router.post(
  "/:boardId/move",
  requireBoardPermission("board:update"),
  boardsController.moveBoardHandler,
);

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