// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render } from "./helpers/render";
import { Figure } from "@/components/Figure";
import { dictionaries } from "@/lib/i18n/dictionaries";

const motion = (reduce: boolean) =>
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: reduce && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} }));

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const props = (amount: number, count = true) => ({ locale: "en" as const, labels: dictionaries.en.figure, source: { kind: "derived" as const }, amount, count });

describe("design step 19, moment 3: a changed amount counts to its new value", () => {
  it("shows the figure as it is on first paint, counts on a change, and screen readers only get the final figure", async () => {
    motion(false);
    const r = render(Figure, props(100));
    const num = () => r.container.querySelector(".figure-num")!;
    expect(num().getAttribute("data-counting")).toBeNull();
    expect(num().textContent).toBe("$100");
    r.rerender(Figure, props(1_000));
    await act(() => new Promise((ok) => setTimeout(ok, 60)));
    expect(num().getAttribute("data-counting")).toBe("true");
    expect(num().querySelector(".visually-hidden")!.textContent).toBe("$1,000");
    await act(() => new Promise((ok) => setTimeout(ok, 500)));
    expect(num().getAttribute("data-counting")).toBeNull();
    expect(num().textContent).toBe("$1,000");
    r.unmount();
  });

  it("only where asked: a calculator's figure shows its new value at once", async () => {
    motion(false);
    const r = render(Figure, props(100, false));
    r.rerender(Figure, props(1_000, false));
    await act(() => new Promise((ok) => setTimeout(ok, 60)));
    expect(r.container.querySelector(".figure-num")!.textContent).toBe("$1,000");
    r.unmount();
  });

  it("with Reduce motion the new figure shows at once", async () => {
    motion(true);
    const r = render(Figure, props(100));
    r.rerender(Figure, props(1_000));
    await act(() => new Promise((ok) => setTimeout(ok, 60)));
    const num = r.container.querySelector(".figure-num")!;
    expect(num.getAttribute("data-counting")).toBeNull();
    expect(num.textContent).toBe("$1,000");
    r.unmount();
  });
});
