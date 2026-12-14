import { z } from "zod";

/** What the feedback form may send. Validated on the server before saving. */
export const feedbackSchema = z
  .object({
    message: z.string().trim().min(1).max(2000),
    page: z
      .string()
      .trim()
      .max(200)
      .regex(/^\/[A-Za-z0-9/_-]*$/)
      .optional()
      .or(z.literal("")),
    // Hidden field that people never fill; bots often do.
    website: z.string().max(0).optional().or(z.literal("")),
  })
  .strict();
