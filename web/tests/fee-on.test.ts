import { describe, expect, it } from "vitest";
import { feeOn } from "../lib/cards/engine";

describe("announced annual fee changes", () => {
  // TD Aeroplan Visa Infinite: $139 to $159 from Jan 25, 2027 (TD's FAQ, read Dec 24, 2026).
  const next = { amount: 159, from: "2027-01-25" };

  it("keeps the current fee before the start day and says when it moves", () => {
    expect(feeOn(139, next, "2027-01-24")).toEqual({ fee: 139, upcoming: next });
  });

  it("uses the new fee from the start day on", () => {
    expect(feeOn(139, next, "2027-01-25")).toEqual({ fee: 159, upcoming: null });
    expect(feeOn(139, next, "2027-06-01")).toEqual({ fee: 159, upcoming: null });
  });

  it("changes nothing when no change is announced or the date is malformed", () => {
    expect(feeOn(120, { amount: null, from: null }, "2027-01-01")).toEqual({ fee: 120, upcoming: null });
    expect(feeOn(120, { amount: 150, from: "soon" }, "2027-01-01")).toEqual({ fee: 120, upcoming: null });
  });
});
