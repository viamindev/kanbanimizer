import {z} from 'zod';

export const CreateBoardSchema = z.object({
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(2_000).optional().nullable(),
});

export type CreateSectionInput = z.infer<typeof CreateBoardSchema>;

export const UpdateBoardSchema = z.object({
    name: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().max(2_000).optional(),
}).refine(
    (input) =>
        input.name          !== undefined ||
        input.description   !== undefined,
    {
        message: "At least one field must be provided"
    }
);

export const MoveBoardSchema = z.object({
    targetSectionId: z.uuid(),
    prevBoardId: z.uuid().nullish(),
    nextBoardId: z.uuid().nullish()
})