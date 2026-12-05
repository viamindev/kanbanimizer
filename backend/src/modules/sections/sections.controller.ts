import type { Request, Response } from "express";
import { z } from "zod";
import {
  BadRequestError,
  NotFoundError,
  UnauthorizedError,
} from "@/utils/errors";
import {
  CreateSectionSchema,
  UpdateSectionSchema,
} from "./sections.schema";
import { AddSectionMemberSchema } from "../members/members.schema";
import * as sectionsService from "./sections.service";

function getLoadedSection(req: Request) {
  if (!req.section) throw new NotFoundError("Section not found");
  return req.section;
}

export async function createSectionHandler(
  req: Request,
  res: Response,
) {
  const userId = req.user?.id;
  if (!userId) throw new UnauthorizedError();

  const projectId = z.uuid().parse(req.params.projectId);
  const input = CreateSectionSchema.parse(req.body);

  const section = await sectionsService.createSection({
    projectId,
    createdByUserId: userId,
    name: input.name,
    description: input.description,
    accessScope: input.accessScope,
  });

  return res.status(201).json({
    message: "Section created successfully",
    data: section,
  });
}

export async function getAllowedProjectSectionsHandler(
  req: Request,
  res: Response,
) {
  const userId = req.user?.id;
  if (!userId) throw new UnauthorizedError();

  const projectId = z.uuid().parse(req.params.projectId);

  const sections = await sectionsService.getAllowedProjectSections({
    projectId,
    userId,
  });

  return res.status(200).json({
    message: "Sections retrieved successfully",
    data: sections,
  });
}

export async function getSectionByIdHandler(
  req: Request,
  res: Response,
) {
  return res.status(200).json({
    message: "Section retrieved successfully",
    data: getLoadedSection(req),
  });
}

export async function updateSectionHandler(
  req: Request,
  res: Response,
) {
  const section = getLoadedSection(req);
  const input = UpdateSectionSchema.parse(req.body);

  const updatedSection = await sectionsService.updateSection({
    projectId: section.projectId,
    sectionId: section.id,
    input,
  });

  if (!updatedSection) throw new NotFoundError("Section not found");

  return res.status(200).json({
    message: "Section updated successfully",
    data: updatedSection,
  });
}

export async function deleteSectionHandler(
  req: Request,
  res: Response,
) {
  const section = getLoadedSection(req);

  const deletedSection = await sectionsService.deleteSection({
    projectId: section.projectId,
    sectionId: section.id,
  });

  if (!deletedSection) throw new NotFoundError("Section not found");

  return res.status(200).json({
    message: "Section deleted successfully",
    data: deletedSection,
  });
}

export async function addSectionMemberByEmailHandler(
  req: Request,
  res: Response,
) {
  const userId = req.user?.id;
  if (!userId) throw new UnauthorizedError();

  const section = getLoadedSection(req);

  if (section.accessScope !== "restricted") {
    throw new BadRequestError(
      "Access can only be granted to restricted sections",
    );
  }

  const { email } = AddSectionMemberSchema.parse(req.body);

  const member = await sectionsService.addSectionMemberByEmail({
    projectId: section.projectId,
    sectionId: section.id,
    grantedByUserId: userId,
    email,
  });

  return res.status(201).json({
    message: "Section access granted successfully",
    data: member,
  });
}

export async function getSectionMembersHandler(
  req: Request,
  res: Response,
) {
  const section = getLoadedSection(req);

  if (section.accessScope !== "restricted") {
    throw new BadRequestError(
      "Project sections inherit all project members",
    );
  }

  const members = await sectionsService.getMembersBySectionId(
    section.projectId,
    section.id,
  );

  return res.status(200).json({
    message: "Section members retrieved successfully",
    data: members,
  });
}