import {z} from 'zod';

export const CreateColumnSchema = z.object({
    name: z.string().trim().min(1).max(120),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional()
});

export type CreateColumnInput = z.infer<typeof CreateColumnSchema>;

export const MoveColumnSchema = z.object({
    prevColumnId: z.uuid().nullish(),
    nextColumnId: z.uuid().nullish()
})