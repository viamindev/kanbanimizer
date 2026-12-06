import type {
  NextFunction,
  Request,
  Response,
} from "express";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { sectionsTable, type Section } from "@/db/schema/sections";
import { ForbiddenError, NotFoundError, UnauthorizedError, } from "@/utils/errors";
import { sectionMembersTable } from "@/db/schema/sectionMembers";
import { can, type Action } from "@/utils/permissions";
import { z } from "zod";

export async function assertSectionAccess(
  req: Request,
  section: Section | undefined,
) {
  const userId = req.user?.id;
  const membership = req.membership;

  if (!userId) throw new UnauthorizedError();
  if (!membership) throw new ForbiddenError();
  if (!section) throw new NotFoundError("Section not found");
  if (membership.projectId !== section.projectId) throw new ForbiddenError();

  if (
    membership.role === "owner" ||
    section.accessScope === "project" ||
    section.createdByUserId === userId
  ) {
    return;
  }

  const [access] = await db
    .select({ userId: sectionMembersTable.userId })
    .from(sectionMembersTable)
    .where(and(
      eq(sectionMembersTable.projectId, section.projectId),
      eq(sectionMembersTable.sectionId, section.id),
      eq(sectionMembersTable.userId, userId),
    ))
    .limit(1);

  if (!access) throw new NotFoundError("Section not found");
}

export async function loadSectionById(
  req: Request<{ sectionId: string }>,
  _res: Response,
  next: NextFunction
) {
  const sectionId = z.uuid().parse(req.params.sectionId);

  const [section] = await db
    .select()
    .from(sectionsTable)
    .where(eq(sectionsTable.id, sectionId));

  if (!section) throw new NotFoundError("Section not found");

  req.section = section;
  next();
}

export async function requireSectionAccess(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  await assertSectionAccess(req, req.section)
  next();
}


export function requireSectionPermission(
  action: Action,
) {
  return (
    req: Request,
    _res: Response,
    next: NextFunction,
  ) => {
    const userId = req.user?.id;
    const membership = req.membership;
    const section = req.section;

    if (!userId) throw new UnauthorizedError();
    if (!membership) throw new ForbiddenError();
    if (!section) throw new NotFoundError("Section not found");

    if (
      !can(membership.role, action, {
        userId,
        resourceCreatedBy: section.createdByUserId,
      })
    ) {
      throw new ForbiddenError();
    }

    next();
  };
}
