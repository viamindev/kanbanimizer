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

router.post(
    "/:cardId/assign",
    requirePermission("card:update"),
    cardsController.assignUserHandler
)

router.delete(
    "/:cardId/assign",
    requirePermission("card:update"),
    cardsController.unassignUserHandler
)

export default router;