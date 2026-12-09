import { Router } from "express";
import { requirePermission } from "@/middleware/permissions.middleware";
import * as cardsController from "./cards.controller";

const router = Router({mergeParams: true});

router.post(
    "/:cardId/move",
    requirePermission("card:update"),
    cardsController.moveCardHandler
);

router.delete(
    "/:cardId",
    requirePermission("card:delete"),
    cardsController.deleteCardHandler,
)

router.patch(
  "/:cardId",
  requirePermission("card:update"),
  cardsController.updateCardHandler,
);

export default router;