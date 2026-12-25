import { describe, expect, it } from "vitest";
import { costsTotal, parseGoals } from "@/lib/goals/schema";
import { minDownPayment, monthlyRate, mortgage, premiumRate, POSTED_FIVE_YEAR } from "@/lib/housing/mortgage";
import { HOME_INSURANCE, INSURANCE_CHECKED_ON, monthlyAverage } from "@/lib/housing/insurance";
import { compareBudget, EMPTY_NEW_PLACE, findMove, insuranceTenure, newHousing, parseNewPlace, placeInsurance, planMove, placeCity, rentFor } from "@/lib/housing/newPlace";
import { DEFAULT_CITY, findCity, RENT_CITIES, RENT_SIZES, RENT_SURVEY } from "@/lib/housing/rents";
import { EMPTY_PROFILE, parseProfile } from "@/lib/profile/schema";
import { PROVINCE_CODES } from "@/lib/tax/provinces";

// Idea 50 (Dimitri, Dec 23, 2026; design step 18): try a new place to rent or buy.

describe("buying: the mortgage, the Canadian way", () => {
  it("matches the design's sample: $450,000, 10% down, 4.79%, 25 years", () => {
    const m = mortgage({ price: 450_000, down: 45_000, rate: 4.79, years: 25 });
    expect(m.insured).toBe(true);
    expect(m.premiumRate).toBe(0.031);
    expect(m.premium).toBe(12_555);
    expect(m.mortgage).toBe(417_555);
    expect(Math.round(m.payment)).toBe(2_379);
    expect(m.schedule).toHaveLength(25);
    expect(m.schedule[24].balance).toBeLessThan(1);
    expect(m.firstYear.interest + m.firstYear.principal).toBeCloseTo(m.payment * 12, 0);
    expect(m.balanceAfterTerm).toBe(m.schedule[4].balance);
  });
  it("compounds twice a year (Interest Act): 6% is 3% a half-year, not 0.5% a month", () => {
    expect(Math.pow(1 + monthlyRate(6), 6)).toBeCloseTo(1.03, 10);
  });
  it("uses FCAC's minimum down payment by price", () => {
    expect(minDownPayment(400_000)).toBe(20_000);
    expect(minDownPayment(600_000)).toBe(35_000);
    expect(minDownPayment(1_500_000)).toBe(300_000);
  });
  it("uses CMHC's premium by loan-to-value, and none at 20% down", () => {
    expect(premiumRate(0.8)).toBe(0);
    expect(premiumRate(0.85)).toBe(0.028);
    expect(premiumRate(0.95)).toBe(0.04);
    const none = mortgage({ price: 500_000, down: 100_000, rate: 5, years: 25 });
    expect(none.insured).toBe(false);
    expect(none.premium).toBe(0);
    expect(none.mortgage).toBe(400_000);
  });
  it("flags a down payment under the minimum and a 30-year insured mortgage", () => {
    expect(mortgage({ price: 600_000, down: 30_000, rate: 5, years: 25 }).belowMinimum).toBe(true);
    expect(mortgage({ price: 450_000, down: 45_000, rate: 5, years: 30 }).longInsured).toBe(true);
  });
  it("starts from the posted 5-year rate when the person hasn't typed one", () => {
    expect(POSTED_FIVE_YEAR.rate).toBe(5.39);
    const p = { ...EMPTY_NEW_PLACE, mode: "buy" as const };
    expect(newHousing(p, "QC")).toBeCloseTo(mortgage({ price: p.price, down: p.down, rate: 5.39, years: p.years }).payment + 133, 2);
  });
});

describe("renting: CMHC's average rents", () => {
  it("covers every province, with a source and the survey's date", () => {
    expect(RENT_SURVEY.surveyed).toBe("2026-10");
    for (const code of PROVINCE_CODES) {
      expect(RENT_CITIES.some((c) => c.province === code)).toBe(true);
      expect(findCity(DEFAULT_CITY[code])?.province).toBe(code);
    }
    for (const c of RENT_CITIES) {
      expect(c.source).toMatch(/^https:\/\/assets\.cmhc-schl\.gc\.ca\/.*\/2026\/rmr-.*-2026-en\.xlsx$/);
      expect(Object.keys(c.rent).length).toBeGreaterThan(0);
      for (const v of Object.values(c.rent)) expect(v).toBeGreaterThan(300);
    }
  });
  it("reads Montréal's October 2026 averages and its zones", () => {
    const mtl = findCity("montreal")!;
    expect(mtl.rent).toEqual({ studio: 1029, b1: 1223, b2: 1391, b3: 1769 });
    expect(mtl.zones!.length).toBeGreaterThan(30);
    expect(mtl.zones!.find((z) => z.name === "Hochelaga-Maisonneuve")!.rent.b1).toBe(1180);
  });
  it("starts from the person's province, and falls back to the city when a zone has no figure for a size", () => {
    expect(placeCity(EMPTY_NEW_PLACE, "ON").id).toBe("toronto");
    const zone = findCity("montreal")!.zones!.find((z) => z.rent.b1 && !z.rent.b3)!;
    const r = rentFor({ ...EMPTY_NEW_PLACE, city: "montreal", zone: zone.name, size: "b3" }, "QC");
    expect(r.fromCity).toBe(true);
    expect(r.average).toBe(1769);
    expect(rentFor({ ...EMPTY_NEW_PLACE, city: "montreal", zone: zone.name, size: "b1" }, "QC").average).toBe(zone.rent.b1);
  });
  it("adds condo fees and a twelfth of the property tax to the mortgage when buying", () => {
    const p = { ...EMPTY_NEW_PLACE, mode: "buy" as const, rate: 4.79, condoFees: 300, propertyTax: 3600 };
    const pay = mortgage({ price: p.price, down: p.down, rate: 4.79, years: p.years }).payment;
    expect(newHousing(p, "QC")).toBeCloseTo(pay + 600 + 133, 2);
    expect(parseNewPlace({ condoFees: -5, propertyTax: "x" })).toMatchObject({ condoFees: 0, propertyTax: 0 });
  });
  it("uses a rent the person typed in place of the average", () => {
    expect(newHousing({ ...EMPTY_NEW_PLACE, city: "montreal", rent: 1500 }, "QC")).toBe(1525);
  });
  it("has every size name for the chips", () => {
    expect(RENT_SIZES).toEqual(["studio", "b1", "b2", "b3"]);
  });
});

describe("the new place in the one profile and the budget", () => {
  it("loads profiles saved before it existed, and cleans what's stored", () => {
    expect(parseProfile({}).newPlace).toEqual(EMPTY_NEW_PLACE);
    const p = parseNewPlace({ mode: "buy", city: "nowhere", size: "b9", years: 99, rate: 80, nowBill: "<x>" });
    expect(p).toMatchObject({ mode: "buy", city: "", size: "b1", years: 25, rate: 25, nowBill: "" });
  });
  it("puts now and the new place side by side: housing's share of take-home and what's left", () => {
    const profile = parseProfile({
      ...EMPTY_PROFILE,
      income: 70_000,
      budget: { ...EMPTY_PROFILE.budget, bills: [{ id: "rent1", name: "Rent", amount: 900, every: "month", day: 1, month: 1 }] },
      newPlace: { ...EMPTY_NEW_PLACE, city: "montreal", size: "b1", nowBill: "rent1" },
    });
    const c = compareBudget(profile, "2027-01-10");
    expect(c.pay).toBeGreaterThan(0);
    expect(c.nowHousing).toBe(900);
    expect(c.newHousing).toBe(1248); // CMHC's $1,223 plus $25 of tenant insurance
    expect(c.leftNew).toBeCloseTo(c.leftNow - 348, 2);
    expect(c.newShare).toBeGreaterThan(c.nowShare!);
  });
});

describe("home and tenant insurance: Statistics Canada's average as the starting line", () => {
  it("holds the 2023 averages from table 11-10-0225-01, with the source and the date read", () => {
    expect(HOME_INSURANCE.yearly).toEqual({ ownerWithMortgage: 1595, ownerNoMortgage: 1436, renter: 295 });
    expect(HOME_INSURANCE.table).toBe("11-10-0225-01");
    expect(HOME_INSURANCE.referenceYear).toBe(2023);
    expect(HOME_INSURANCE.sourceUrl).toBe("https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1110022501");
    expect(INSURANCE_CHECKED_ON).toBe("2026-12-25");
  });
  it("turns each into a month, to whole dollars", () => {
    expect(monthlyAverage("renter")).toBe(25); // 295 / 12 = 24.58
    expect(monthlyAverage("ownerWithMortgage")).toBe(133); // 1,595 / 12 = 132.92
    expect(monthlyAverage("ownerNoMortgage")).toBe(120); // 1,436 / 12 = 119.67
  });
  it("uses the with-mortgage figure when the plan has a mortgage, the without-mortgage one when paid in full", () => {
    const buy = { ...EMPTY_NEW_PLACE, mode: "buy" as const };
    expect(insuranceTenure(EMPTY_NEW_PLACE)).toBe("renter");
    expect(insuranceTenure(buy)).toBe("ownerWithMortgage");
    expect(placeInsurance(buy)).toBe(133);
    const cash = { ...buy, down: buy.price };
    expect(insuranceTenure(cash)).toBe("ownerNoMortgage");
    expect(placeInsurance(cash)).toBe(120);
    expect(newHousing(cash, "QC")).toBe(120);
  });
  it("adds the line to the monthly total, and the person's own figure wins", () => {
    expect(newHousing({ ...EMPTY_NEW_PLACE, city: "montreal", size: "b1" }, "QC")).toBe(1223 + 25);
    expect(newHousing({ ...EMPTY_NEW_PLACE, city: "montreal", size: "b1", insurance: 40 }, "QC")).toBe(1263);
    expect(newHousing({ ...EMPTY_NEW_PLACE, city: "montreal", size: "b1", insurance: 0 }, "QC")).toBe(1223);
    const buy = { ...EMPTY_NEW_PLACE, mode: "buy" as const, rate: 4.79 };
    const pay = mortgage({ price: buy.price, down: buy.down, rate: 4.79, years: buy.years }).payment;
    expect(newHousing({ ...buy, insurance: 150 }, "QC")).toBeCloseTo(pay + 150, 2);
  });
  it("keeps the average until the person types a figure, and cleans what's stored", () => {
    expect(EMPTY_NEW_PLACE.insurance).toBeNull();
    expect(parseNewPlace({}).insurance).toBeNull();
    expect(parseNewPlace({ insurance: 61.5 }).insurance).toBe(61.5);
    expect(parseNewPlace({ insurance: 0 }).insurance).toBe(0);
    expect(parseNewPlace({ insurance: -3 }).insurance).toBeNull();
    expect(parseNewPlace({ insurance: "x" }).insurance).toBeNull();
  });
});

describe("the moving-out goal", () => {
  const labels = { firstRent: "First month's rent", truck: "Truck", furniture: "Furniture", kitchen: "Kitchen", setup: "Setup" };
  let n = 0;
  const ctx = { today: "2027-01-10", name: "Moving out", labels, firstRent: 1223, newId: () => `id${++n}` };
  it("adds a goal of kind move with a box for each cost, the first month's rent filled", () => {
    const goals = planMove([], ctx)!;
    const move = findMove(goals)!;
    expect(move.kind).toBe("move");
    expect(move.costs!.map((c) => c.name)).toEqual(Object.values(labels));
    expect(move.target).toBe(1223);
    expect(move.date).toBe("2027-07");
    expect(planMove(goals, ctx)).toBe(goals);
  });
  it("buying fills the cash at closing into the boxes", () => {
    const buyLabels = { ...labels, downPayment: "Down payment", transferTax: "Tax on buying", insuranceTax: "Insurance tax", legal: "Notary", inspection: "Inspection" };
    const goals = planMove([], { ...ctx, labels: buyLabels, firstRent: 0, buy: { downPayment: 45_000, transferTax: 4_815, insuranceTax: 1_129.95, legal: 1_800, inspection: 600 } })!;
    const move = findMove(goals)!;
    expect(move.costs!.map((c) => c.name)).toEqual(["Down payment", "Tax on buying", "Insurance tax", "Notary", "Inspection", "Truck", "Furniture", "Kitchen", "Setup"]);
    expect(move.target).toBe(45_000 + 4_815 + 1_130 + 1_800 + 600);
  });
  it("keeps the boxes in the profile, and the goal costs their total", () => {
    const [g] = parseGoals([{ id: "m1", name: "Moving out", kind: "move", target: 5, saved: 0, date: "2027-07", pace: "around", costs: [{ id: "c1", name: "Truck", amount: 400 }, { id: "c2", name: "Furniture", amount: 1250.5 }, { bad: true }] }]);
    expect(g.costs).toHaveLength(2);
    expect(g.target).toBe(1650.5);
    expect(costsTotal(g.costs!)).toBe(1650.5);
    expect(parseGoals([{ id: "g1", name: "Trip", kind: "trip", target: 3000, saved: 0, date: "2027-07", pace: "around" }])[0].costs).toBeUndefined();
  });
});

describe("the new place stack on Home", () => {
  it("is suggested once the person tries a place or plans a move, not before", async () => {
    const { relevantStacks, STACK_HREF } = await import("@/lib/dashboard/stacks");
    expect(STACK_HREF.place).toBe("/tools/new-place");
    expect(relevantStacks(EMPTY_PROFILE)).not.toContain("place");
    expect(relevantStacks({ ...EMPTY_PROFILE, newPlace: { ...EMPTY_NEW_PLACE, city: "toronto" } })).toContain("place");
    const goals = planMove([], { today: "2027-01-10", name: "Moving out", labels: { firstRent: "a", truck: "b", furniture: "c", kitchen: "d", setup: "e" }, firstRent: 0, newId: () => Math.random().toString(36).slice(2, 10) })!;
    expect(relevantStacks({ ...EMPTY_PROFILE, goals })).toContain("place");
  });
});

describe("the Excel export", () => {
  it("lists a goal's cost boxes and the place tried", async () => {
    const { profileSheets } = await import("@/lib/export/profile");
    const { en } = await import("@/lib/i18n/dictionaries");
    const p = parseProfile({
      ...EMPTY_PROFILE,
      goals: [{ id: "m1", name: "Moving out", kind: "move", target: 0, saved: 0, date: "2027-07", pace: "around", costs: [{ id: "c1", name: "Truck", amount: 400 }] }],
      newPlace: { ...EMPTY_NEW_PLACE, city: "toronto", condoFees: 350 },
    });
    const rows = profileSheets(p, en)[0].rows.map((r) => r.join("|"));
    expect(rows).toContain("Goal cost: Moving out, Truck|400");
    expect(rows).toContain(`${en.place.exportCity}|Toronto`);
    expect(rows).toContain(`${en.place.condoFees}|350`);
  });
});

describe("closing costs and buyer credits (idea 52)", () => {
  it("matches each government's own worked example", async () => {
    const { byBands, MONTREAL_2027, QUEBEC_2027, ONTARIO, BC } = await import("@/lib/housing/closing");
    expect(byBands(700_000, MONTREAL_2027)).toBe(9_303.5); // montreal.ca 2027 example
    expect(byBands(350_000, QUEBEC_2027)).toBe(3_315); // quebec.ca 2027 example
    expect(byBands(400_000, ONTARIO)).toBe(4_475); // ontario.ca example
    expect(byBands(500_000, BC)).toBe(8_000); // gov.bc.ca table: $500,000 pays $8,000
    expect(byBands(600_000, BC)).toBe(10_000);
  });

  it("applies first-time relief and credits by province", async () => {
    const { closingCosts } = await import("@/lib/housing/closing");
    const on = closingCosts({ price: 450_000, down: 45_000, province: "ON", cityId: "ottawa", firstTime: true });
    expect(on.region).toBe("ontario");
    expect(on.transferTax).toBe(5_475);
    expect(on.firstTimeRelief).toBe(4_000);
    expect(on.cashAtClosing).toBe(46_475);
    expect(on.federalCredit).toBe(1_400);
    expect(on.quebecCredit).toBe(0);
    // B.C.: the whole tax off up to $500,000, $8,000 to $835,000, then less (gov.bc.ca table: $840,000 gets $6,400).
    expect(closingCosts({ price: 480_000, down: 48_000, province: "BC", cityId: "vancouver", firstTime: true }).transferDue).toBe(0);
    expect(closingCosts({ price: 840_000, down: 84_000, province: "BC", cityId: "vancouver", firstTime: true }).firstTimeRelief).toBe(6_400);
    expect(closingCosts({ price: 3_500_000, down: 700_000, province: "BC", cityId: "vancouver", firstTime: false }).transferTax).toBe(2_000 + 36_000 + 45_000 + 10_000);
    const mtl = closingCosts({ price: 700_000, down: 70_000, province: "QC", cityId: "montreal", firstTime: true });
    expect(mtl.region).toBe("montreal");
    expect(mtl.transferDue).toBe(9_303.5);
    expect(mtl.quebecCredit).toBe(1_400);
    expect(closingCosts({ price: 350_000, down: 35_000, province: "QC", cityId: "gatineau", firstTime: false }).transferTax).toBe(3_315);
    const pe = closingCosts({ price: 450_000, down: 45_000, province: "PE", cityId: "charlottetown", firstTime: false });
    expect(pe.region).toBeNull();
    expect(pe.cashAtClosing).toBe(45_000);
  });
});

describe("Alberta land titles fees", () => {
  it("charges $50 plus $5 for each $5,000 or part of it, on the price and on the mortgage", async () => {
    const { albertaTitleFee, closingCosts, hasFirstTimeRelief } = await import("@/lib/housing/closing");
    expect(albertaTitleFee(0)).toBe(0);
    expect(albertaTitleFee(5_000)).toBe(55);
    expect(albertaTitleFee(5_001)).toBe(60);
    // $450,000 transfer: 50 + 5 x 90 = 500; $405,000 mortgage: 50 + 5 x 81 = 455.
    const ab = closingCosts({ price: 450_000, down: 45_000, province: "AB", cityId: "calgary", firstTime: true });
    expect(ab.region).toBe("alberta");
    expect(ab.transferTax).toBe(955);
    expect(ab.firstTimeRelief).toBe(0);
    expect(ab.cashAtClosing).toBe(45_955);
    // The insurance premium added to the loan counts in the mortgage's principal: $417,555 is 84 steps.
    expect(closingCosts({ price: 450_000, down: 45_000, province: "AB", cityId: "edmonton", firstTime: false, premium: 12_555 }).transferTax).toBe(500 + 470);
    // Paid in cash: only the transfer.
    expect(closingCosts({ price: 450_000, down: 450_000, province: "AB", cityId: "calgary", firstTime: false }).transferTax).toBe(500);
    expect(hasFirstTimeRelief("alberta")).toBe(false);
    expect(hasFirstTimeRelief("halifax")).toBe(false);
    expect(hasFirstTimeRelief("toronto")).toBe(true);
  });
});

describe("closing quotes (design step 18)", () => {
  it("counts the notary and inspection quotes only once typed", async () => {
    const { closingCosts } = await import("@/lib/housing/closing");
    const base = { price: 450_000, down: 45_000, province: "QC" as const, cityId: "montreal", firstTime: false };
    expect(closingCosts(base).cashAtClosing).toBe(49_815);
    expect(closingCosts({ ...base, quotes: 1_800 + 600 }).cashAtClosing).toBe(52_215);
  });
});

describe("sales tax on the mortgage insurance premium", () => {
  it("adds each province's rate to the cash at closing, and none in Manitoba", async () => {
    const { closingCosts } = await import("@/lib/housing/closing");
    const { premiumTax } = await import("@/lib/housing/mortgage");
    const qc = closingCosts({ price: 450_000, down: 45_000, province: "QC", cityId: "montreal", firstTime: false, premium: 12_555 });
    expect(qc.premiumTax).toBe(1_129.95); // Revenu Québec 9%
    expect(qc.cashAtClosing).toBe(45_000 + 4_815 + 1_129.95);
    expect(premiumTax(10_000, "ON")).toBe(800);
    expect(premiumTax(10_000, "SK")).toBe(600);
    expect(premiumTax(10_000, "MB")).toBe(0); // RST bulletin 061: mortgage insurance is non-taxable
    expect(premiumTax(10_000, "AB")).toBe(0);
  });
});

describe("Toronto's own land transfer tax", () => {
  it("adds Toronto's tax on top of Ontario's, with both first-time rebates", async () => {
    const { closingCosts, byBands, TORONTO_MLTT } = await import("@/lib/housing/closing");
    // toronto.ca's 2024 briefing table: $400,000 pays $4,475, $750,000 pays $11,475.
    expect(byBands(400_000, TORONTO_MLTT)).toBe(4_475);
    expect(byBands(750_000, TORONTO_MLTT)).toBe(11_475);
    const to = closingCosts({ price: 750_000, down: 75_000, province: "ON", cityId: "toronto", firstTime: false });
    expect(to.transferTax).toBe(11_475);
    expect(to.cityTax).toBe(11_475);
    expect(to.transferDue).toBe(22_950);
    const first = closingCosts({ price: 750_000, down: 75_000, province: "ON", cityId: "toronto", firstTime: true });
    expect(first.firstTimeRelief).toBe(4_000);
    expect(first.cityRelief).toBe(4_475);
    expect(first.transferDue).toBe(22_950 - 4_000 - 4_475);
    expect(closingCosts({ price: 750_000, down: 75_000, province: "ON", cityId: "ottawa", firstTime: false }).cityTax).toBe(0);
  });
});

describe("Manitoba, New Brunswick and Halifax transfer taxes", () => {
  it("uses each government's own rule", async () => {
    const { closingCosts } = await import("@/lib/housing/closing");
    // Manitoba: 0 + 300 + 600 + 750 + 2% of 250,000 = 6,650 on $450,000.
    expect(closingCosts({ price: 450_000, down: 45_000, province: "MB", cityId: "winnipeg", firstTime: false }).transferTax).toBe(6_650);
    expect(closingCosts({ price: 300_000, down: 30_000, province: "NB", cityId: "moncton", firstTime: false }).transferTax).toBe(3_000);
    expect(closingCosts({ price: 400_000, down: 40_000, province: "NS", cityId: "halifax", firstTime: false }).transferTax).toBe(6_000);
    expect(closingCosts({ price: 400_000, down: 40_000, province: "NS", cityId: "cape-breton", firstTime: false }).region).toBeNull();
  });
});

describe("placeClosing", () => {
  it("reads the closing card straight from the place tried", async () => {
    const { placeClosing, EMPTY_NEW_PLACE } = await import("@/lib/housing/newPlace");
    // The design's sample: $450,000 with 10% down in Montréal at the posted rate, no quotes.
    const c = placeClosing({ ...EMPTY_NEW_PLACE, mode: "buy", city: "montreal" }, "QC");
    expect(c.transferDue).toBe(4_815);
    expect(c.premiumTax).toBe(1_129.95);
    expect(c.cashAtClosing).toBe(45_000 + 4_815 + 1_129.95);
  });
});

describe("Saskatchewan land titles fees (ISC)", () => {
  it("charges 0.4% of the value to transfer and a mortgage fee by the mortgage's amount", async () => {
    const { closingCosts, saskMortgageFee, saskTransferFee } = await import("@/lib/housing/closing");
    expect(saskTransferFee(500)).toBe(0);
    expect(saskTransferFee(6_300)).toBe(25);
    expect(saskTransferFee(350_000)).toBe(1_400);
    expect(saskMortgageFee(0)).toBe(0);
    expect(saskMortgageFee(249_000)).toBe(180);
    expect(saskMortgageFee(250_000)).toBe(250);
    expect(saskMortgageFee(500_000)).toBe(250);
    expect(saskMortgageFee(500_001)).toBe(500);
    expect(saskMortgageFee(1_200_000)).toBe(1_000);
    // $350,000 with 20% down: $1,400 to transfer, $250 for the $280,000 mortgage.
    const sk = closingCosts({ price: 350_000, down: 70_000, province: "SK", cityId: "regina", firstTime: true });
    expect(sk.region).toBe("saskatchewan");
    expect(sk.transferTax).toBe(1_650);
    expect(sk.firstTimeRelief).toBe(0);
  });
});

describe("Newfoundland and Labrador registration fees", () => {
  it("charges $100 on the first $500 and 40 cents for each further $100 or part (Registry of Deeds, read Dec 24, 2026)", async () => {
    const { closingCosts, nlDeedFee, nlMortgageFee } = await import("@/lib/housing/closing");
    expect(nlDeedFee(0)).toBe(0);
    expect(nlDeedFee(500)).toBe(100);
    expect(nlDeedFee(501)).toBe(100.4);
    expect(nlDeedFee(350_000)).toBe(1_498);
    expect(nlMortgageFee(280_000)).toBe(1_218);
    expect(nlMortgageFee(2_000_000)).toBe(5_000);
    // $350,000 with 20% down: $1,498 for the deed, $1,218 for the $280,000 mortgage.
    const nl = closingCosts({ price: 350_000, down: 70_000, province: "NL", cityId: "st-john-s", firstTime: true });
    expect(nl.region).toBe("newfoundland");
    expect(nl.transferTax).toBe(2_716);
    expect(nl.firstTimeRelief).toBe(0);
  });
});
