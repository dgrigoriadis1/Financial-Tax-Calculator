/**
 * The person's own details as a workbook they can keep (Dimitri's pick, Dec
 * 19, 2026: free export to Excel). Everything comes from the profile in this
 * browser; the file is made here and nothing is sent anywhere.
 */
import { hasNewPlace, placeCity, placeRate } from "../housing/newPlace";
import type { BillEvery } from "../budget/schema";
import { SPEND_CATEGORIES } from "../cards/engine";
import type { Dictionary } from "../i18n/dictionaries";
import { EMPTY_PENSIONS, TAX_RETURN_NUMBERS, type Profile } from "../profile/schema";
import { PROVINCES } from "../tax/provinces";
import type { Sheet } from "./xlsx";

export function profileSheets(p: Profile, t: Dictionary): Sheet[] {
  const x = t.exportData;
  const b = t.budget;
  const every: Record<BillEvery, string> = { week: b.everyWeek, "2weeks": b.every2weeks, month: b.everyMonth, quarter: b.everyQuarter, year: b.everyYear };
  const yes = (v: boolean) => (v ? x.yes : x.no);
  return [
    {
      name: x.sheets.details,
      rows: [
        [x.cols.field, x.cols.value],
        [t.check.province, PROVINCES[p.province].name],
        [t.check.income, p.income],
        [t.check.rrsp, p.rrsp],
        [x.cols.rrspRoom, p.rrspRoom],
        [x.cols.tfsaRoom, p.tfsaRoom],
        [x.cols.fhsaRoom, p.fhsaRoom],
        [t.profile.variableDebtRow, p.variableDebt],
        [t.cash.balance, p.idleCash.balance],
        [t.guard.tfsaIn, p.guard.tfsaIn],
        [t.guard.tfsaOut, p.guard.tfsaOut],
        [t.guard.rrspIn, p.guard.rrspIn],
        [t.guard.fhsaIn, p.guard.fhsaIn],
        [t.loan.payment, p.studentLoanPayment],
        ...(p.turned18 > 0 ? [[t.room.turned18, p.turned18]] : []),
        ...(JSON.stringify(p.pensions) !== JSON.stringify(EMPTY_PENSIONS)
          ? [[t.pensions.cppAt65, p.pensions.cppAt65], [t.pensions.years, p.pensions.yearsInCanada], [t.pensions.other, p.pensions.otherIncome], [t.pensions.until, p.pensions.untilAge]]
          : []),
        ...(p.fx.yearly > 0 ? [[t.fx.yearly, p.fx.yearly], [t.fx.size, p.fx.size]] : []),
        ...(p.brokerage.cash > 0 ? [[t.brokerage.cash, p.brokerage.cash]] : []),
        ...TAX_RETURN_NUMBERS.filter((k) => p.taxReturn[k] > 0).map((k) => [t.fields[k], p.taxReturn[k]]),
        ...p.goals.flatMap((g) => [
          [t.goals.exportRow.split("{name}").join(g.name).split("{date}").join(g.date), g.target],
          ...(g.costs ?? []).map((c) => [t.goals.exportCost.split("{goal}").join(g.name).split("{name}").join(c.name), c.amount]),
        ]),
        ...p.rainyDay.costs.map((c) => [t.rainy.exportRow.split("{name}").join(c.name).split("{date}").join(c.date), c.amount]),
        ...(hasNewPlace(p.newPlace)
          ? [
              [t.place.exportCity, placeCity(p.newPlace, p.province).name],
              ...(p.newPlace.rent > 0 ? [[t.place.ownRent, p.newPlace.rent]] : []),
              [t.place.price, p.newPlace.price],
              [t.place.down, p.newPlace.down],
              [t.place.rate, placeRate(p.newPlace)],
              ...(p.newPlace.condoFees > 0 ? [[t.place.condoFees, p.newPlace.condoFees]] : []),
              ...(p.newPlace.propertyTax > 0 ? [[t.place.propertyTax, p.newPlace.propertyTax]] : []),
              ...(p.newPlace.legalFee > 0 ? [[t.place.exportLegal, p.newPlace.legalFee]] : []),
              ...(p.newPlace.inspection > 0 ? [[t.place.exportInspection, p.newPlace.inspection]] : []),
              ...(p.newPlace.insurance !== null ? [[t.place.exportInsurance, p.newPlace.insurance]] : []),
            ]
          : []),
      ],
    },
    {
      name: x.sheets.spending,
      rows: [[x.cols.category, x.cols.monthly], ...SPEND_CATEGORIES.filter((c) => (p.spend[c] ?? 0) > 0).map((c) => [t.cards.categories[c], p.spend[c] ?? 0])],
    },
    {
      name: x.sheets.bills,
      rows: [[x.cols.name, x.cols.amount, x.cols.every, x.cols.day], ...p.budget.bills.map((bill) => [bill.name, bill.amount, every[bill.every], bill.day])],
    },
    {
      name: x.sheets.planned,
      rows: [[x.cols.name, x.cols.amount, x.cols.date, x.cols.yearly], ...p.budget.planned.map((pl) => [pl.name, pl.amount, pl.date, yes(pl.yearly)])],
    },
    {
      name: x.sheets.own,
      rows: [
        [x.cols.kind, x.cols.name, x.cols.value, x.cols.feePct, x.cols.accountFee],
        ...p.assets.map((a) => [t.worth.kinds[a.kind], a.name, a.value, a.feePct, a.accountFee]),
      ],
    },
    {
      name: x.sheets.owe,
      rows: [[x.cols.kind, x.cols.amount, x.cols.rate], ...p.debts.map((d) => [t.next.kinds[d.kind], d.balance, d.rate])],
    },
    {
      name: x.sheets.resp,
      rows: [[x.cols.name, x.cols.age, t.guard.lifetimeIn, t.guard.yearIn], ...p.guard.resp.map((c) => [c.name, c.age, c.lifetimeIn, c.yearIn])],
    },
  ];
}
