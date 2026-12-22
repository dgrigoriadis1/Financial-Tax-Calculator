import { z } from "zod";
import { cleanMessage } from "../security/text";

/** What the feedback form may send. Validated on the server before saving. */
export const feedbackSchema = z
  .object({
    // Invisible characters and half emoji are dropped first (docs/RESILIENCE.md case 13).
    message: z.string().transform(cleanMessage).pipe(z.string().min(1).max(2000)),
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
