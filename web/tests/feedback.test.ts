import { describe, expect, it } from "vitest";
import { feedbackSchema } from "../lib/feedback/schema";

describe("feedback validation", () => {
  it("accepts a normal message from a page", () => {
    expect(feedbackSchema.safeParse({ message: "Love the calculator", page: "/tools/tax-calculator" }).success).toBe(true);
  });
  it("rejects empty or very long messages", () => {
    expect(feedbackSchema.safeParse({ message: "   " }).success).toBe(false);
    expect(feedbackSchema.safeParse({ message: "x".repeat(2001) }).success).toBe(false);
  });
  it("only keeps same-site paths, never full addresses", () => {
    expect(feedbackSchema.safeParse({ message: "hi", page: "https://evil.example" }).success).toBe(false);
    expect(feedbackSchema.safeParse({ message: "hi", page: "//evil.example" }).success).toBe(false);
  });
  it("drops submissions that fill the hidden bot trap", () => {
    expect(feedbackSchema.safeParse({ message: "hi", website: "spam.example" }).success).toBe(false);
  });
  it("rejects extra fields such as a user id", () => {
    expect(feedbackSchema.safeParse({ message: "hi", user_id: "someone-else" }).success).toBe(false);
  });
});
