import { z } from "zod";

export const createNoteSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title must not exceed 200 characters"),
  content: z.string().min(1, "Note content is required"),
  shareType: z.enum(["ONE_TIME", "TIME_BASED"]),
  accessType: z.enum(["PUBLIC", "PASSWORD"]),
  expiryDateTime: z.string().nullable().optional(),
  password: z.string().nullable().optional(),
});

export type CreateNoteInput = z.infer<typeof createNoteSchema>;
