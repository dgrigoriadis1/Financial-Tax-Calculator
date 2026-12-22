// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render } from "./helpers/render";
import { en } from "../lib/i18n/dictionaries";
import { FEEDBACK_DRAFT_KEY, FEEDBACK_MAX, dropFeedbackDraft, keepFeedbackDraft, parseFeedbackDraft, readFeedbackDraft } from "../lib/feedback/draft";

// The feedback box keeps what's typed on this device until it's sent (TECHNICAL 3.42).

const sendFeedback = vi.fn();
vi.mock("../app/feedback/actions", () => ({ sendFeedback: (...a: unknown[]) => sendFeedback(...a) }));
const { FeedbackForm } = await import("../app/feedback/FeedbackForm");

const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });

beforeEach(() => {
  window.localStorage.clear();
  sendFeedback.mockReset();
});
afterEach(() => {
  document.body.innerHTML = "";
});

describe("feedback draft", () => {
  it("reads back clean text: line breaks stay, invisible characters and half emoji go", () => {
    expect(parseFeedbackDraft("Line one\r\nLine two")).toBe("Line one\nLine two");
    expect(parseFeedbackDraft(`Hi\u0000 there\u202e \ud83d`)).toBe("Hi there");
    expect(parseFeedbackDraft(null)).toBe("");
    expect(parseFeedbackDraft("x".repeat(FEEDBACK_MAX + 500))).toHaveLength(FEEDBACK_MAX);
  });

  it("keeps, reads and drops; an emptied box keeps nothing", () => {
    keepFeedbackDraft("Great tool");
    expect(readFeedbackDraft()).toBe("Great tool");
    keepFeedbackDraft("   ");
    expect(window.localStorage.getItem(FEEDBACK_DRAFT_KEY)).toBeNull();
    keepFeedbackDraft("Again");
    dropFeedbackDraft();
    expect(readFeedbackDraft()).toBe("");
  });

  it("the form brings the words back after a reload, and keeps new typing", async () => {
    window.localStorage.setItem(FEEDBACK_DRAFT_KEY, "Half-written idea");
    const r = render(FeedbackForm, { t: en, page: "/budget", shown: "0" });
    await flush();
    const box = r.container.querySelector<HTMLTextAreaElement>("#feedback-message")!;
    expect(box.value).toBe("Half-written idea");
    const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!;
    act(() => {
      set.call(box, "Half-written idea, finished");
      box.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(window.localStorage.getItem(FEEDBACK_DRAFT_KEY)).toBe("Half-written idea, finished");
  });

  it("a send that fails keeps the words; a send that works drops them", async () => {
    keepFeedbackDraft("Keep me");
    sendFeedback.mockResolvedValueOnce({ status: "error", message: "Keep me" });
    const r = render(FeedbackForm, { t: en, page: "", shown: "0" });
    await flush();
    await act(async () => { r.container.querySelector("form")!.requestSubmit(); });
    await flush();
    expect(r.container.textContent).toContain(en.feedback.error);
    expect(r.container.querySelector<HTMLTextAreaElement>("#feedback-message")!.value).toBe("Keep me");
    expect(readFeedbackDraft()).toBe("Keep me");
    sendFeedback.mockResolvedValueOnce({ status: "sent" });
    await act(async () => { r.container.querySelector("form")!.requestSubmit(); });
    await flush();
    expect(r.container.textContent).toContain(en.feedback.sent);
    expect(window.localStorage.getItem(FEEDBACK_DRAFT_KEY)).toBeNull();
  });
});
