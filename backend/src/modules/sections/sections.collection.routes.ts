import { Router } from "express";
import { requirePermission } from "@/middleware/permissions.middleware";
import * as sectionsController from "./sections.controller";

const router = Router({ mergeParams: true });

router.get(
  "/",
  requirePermission("section:read"),
  sectionsController.getAllowedProjectSectionsHandler,
);

router.post(
  "/",
  requirePermission("section:create"),
  sectionsController.createSectionHandler,
);

export default router;