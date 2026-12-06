import { Router } from "express";
import { requireAuth } from "@/middleware/auth.middleware";
import { requireMembership } from "@/middleware/membership.middleware";
import { requirePermission } from "@/middleware/permissions.middleware";
import { requireSectionAccess } from "@/middleware/section.middleware";
import {
  loadBoardContext,
  requireBoardPermission,
} from "@/middleware/board.middleware";
import * as boardsController from "./boards.controller";

const router = Router();

// router.use(
//   "/:boardId/move",
//   requirePermission("board:move"),
//   requireSectionAccess,
//   boardsController.moveBoardHandler
// )

router.use(
  "/:boardId",
  requireAuth,
  loadBoardContext,
  requireMembership((req) => req.section?.projectId),
  requireSectionAccess,
);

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