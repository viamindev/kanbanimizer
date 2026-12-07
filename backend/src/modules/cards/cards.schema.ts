import { z } from "zod";

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const CreateCardSchema = z.object({
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().max(10_000).nullish(),
    backgroundColor: hexColor.optional(),
    textColor: hexColor.optional(),
});

export const UpdateCardSchema = z.object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(10_000).nullish(),
    backgroundColor: hexColor.optional(),
    textColor: hexColor.optional(),
}).refine((input) => Object.values(input).some((v) => v !== undefined), {
    message: "At least one field must be provided",
});

export const MoveCardSchema = z.object({
    targetColumnId: z.uuid(),
    prevCardId: z.uuid().nullish(),
    nextCardId: z.uuid().nullish(),
});