import { z } from "zod";

export const quickStartPromptSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(2, "Enter at least 2 characters to route a request.")
    .max(1000, "Keep quick-start requests under 1,000 characters.")
});

export type QuickStartPromptInput = z.infer<typeof quickStartPromptSchema>;
