import { Router } from "express";
import { requireAuth } from "@/middleware/auth.middleware";
import { requireMembership } from "@/middleware/membership.middleware";
import { requirePermission } from "@/middleware/permissions.middleware";
import {
  loadSectionById,
  requireSectionAccess,
  requireSectionPermission,
} from "@/middleware/section.middleware";
import boardsCollectionRouter from "@/modules/boards/boards.collection.routes";
import * as sectionsController from "./sections.controller";

const router = Router();

router.use(
  "/:sectionId",
  requireAuth,
  loadSectionById,
  requireMembership((req) => req.section?.projectId),
  requireSectionAccess,
);

router.get(
  "/:sectionId",
  requirePermission("section:read"),
  sectionsController.getSectionByIdHandler,
);

router.patch(
  "/:sectionId",
  requireSectionPermission("section:update"),
  sectionsController.updateSectionHandler,
);

router.delete(
  "/:sectionId",
  requireSectionPermission("section:delete"),
  sectionsController.deleteSectionHandler,
);

router.get(
  "/:sectionId/members",
  requirePermission("section:member:read"),
  sectionsController.getSectionMembersHandler,
);

router.post(
  "/:sectionId/members",
  requirePermission("section:member:add"),
  sectionsController.addSectionMemberByEmailHandler,
);

router.use(
  "/:sectionId/boards",
  boardsCollectionRouter,
);

export default router;