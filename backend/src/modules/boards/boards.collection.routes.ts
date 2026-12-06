import { Router } from "express";
import { requirePermission } from "@/middleware/permissions.middleware";
import * as boardsController from "./boards.controller";

const router = Router({ mergeParams: true });

router.get(
  "/",
  requirePermission("board:read"),
  boardsController.getBoardsHandler,
);

router.post(
  "/",
  requirePermission("board:create"),
  boardsController.createBoardHandler,
);


export default router;