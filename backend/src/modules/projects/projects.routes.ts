import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "@/middleware/auth.middleware";
import { requireMembership } from "@/middleware/membership.middleware";
import { requirePermission } from "@/middleware/permissions.middleware";
import sectionsCollectionRouter from "@/modules/sections/sections.collection.routes";
import * as projectsController from "./projects.controller";

const router = Router();

router.use(requireAuth);

router.param("projectId", (_req, _res, next, value) => {
  const result = z.uuid().safeParse(value);

  if (!result.success) {
    next(result.error);
    return;
  }

  next();
});

router.param("memberUserId", (_req, _res, next, value) => {
  const result = z.uuid().safeParse(value);

  if (!result.success) {
    next(result.error);
    return;
  }

  next();
});

router.get(
  "/",
  projectsController.getAccessibleProjectsByUserIdHandler,
);

router.post(
  "/",
  projectsController.createProjectHandler,
);

router.use(
  "/:projectId",
  requireMembership("projectId"),
);

router.get(
  "/:projectId",
  requirePermission("project:read"),
  projectsController.getProjectByIdHandler,
);

router.patch(
  "/:projectId",
  requirePermission("project:update"),
  projectsController.updateProjectHandler,
);

router.delete(
  "/:projectId",
  requirePermission("project:delete"),
  projectsController.deleteProjectHandler,
);

router.get(
  "/:projectId/members",
  requirePermission("member:read"),
  projectsController.getProjectMembersByIdHandler,
);

router.post(
  "/:projectId/members",
  requirePermission("member:invite"),
  projectsController.addProjectMemberByEmailHandler,
);

router.delete(
  "/:projectId/members/:memberUserId",
  requirePermission("member:remove"),
  projectsController.removeProjectMemberHandler,
);

router.use(
  "/:projectId/sections",
  sectionsCollectionRouter,
);

export default router;