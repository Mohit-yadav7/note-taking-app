import { z } from "zod";

export const unlockPasswordSchema = z.object({
  password: z.string().min(1, "Password is required to unlock this note"),
});

export type UnlockPasswordInput = z.infer<typeof unlockPasswordSchema>;
