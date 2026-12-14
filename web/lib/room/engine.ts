/**
 * Savings room (MVP tool 4): what's left in your RRSP, TFSA and FHSA, the next
 * deadline, what a contribution gets back in tax, and how much of it your
 * budget can cover by then. Not advice on which account to use.
 */
import { calculateTax, EMPTY_INPUTS, marginalRates } from "../tax/engine";
import { CURRENT_TAX_YEAR } from "../tax/years";
import type { ProvinceCode } from "../tax/provinces";
import { dayOf } from "../budget/engine";
import { FHSA_ANNUAL, FHSA_CARRYFORWARD_MAX, RRSP_DEADLINE, TFSA_LIMIT } from "./limits";

export interface RoomInput {
  province: ProvinceCode;
  income: number;
  /** RRSP deduction limit from the latest notice of assessment. 0 = not entered. */
  rrspRoom: number;
  /** Planned RRSP contribution (shared with the money check). */
  rrspPlanned: number;
  /** TFSA room from CRA My Account. 0 = not entered. */
  tfsaRoom: number;
  /** FHSA participation room this year. 0 = not entered or no FHSA. */
  fhsaRoom: number;
  /** Average money left over each month from the living budget; 0 when there's no budget or it runs short. */
  monthlyLeftover: number;
}

export interface RoomResult {
  rrsp: {
    taxYear: number | null;
    deadline: string | null;
    daysLeft: number;
    contribution: number;
    refund: number;
    marginalRate: number;
    /** What the budget could set aside before the deadline. */
    budgetCanCover: number;
  };
  tfsa: { room: number; nextDate: string | null; nextIncrease: number; roomAfter: number };
  fhsa: { room: number; deadline: string; contribution: number; refund: number; budgetCanCover: number };
}

/** The refund from deducting `amount` from employment income, using the tax calculator's figures. */
export function refundFor(province: ProvinceCode, income: number, amount: number): number {
  if (income <= 0 || amount <= 0) return 0;
  const base = { ...EMPTY_INPUTS, province, year: CURRENT_TAX_YEAR, employment: income };
  return Math.max(0, calculateTax(base).totalTax - calculateTax({ ...base, rrsp: Math.min(amount, income) }).totalTax);
}

/** TFSA room for someone who has never contributed, counting each year from the one they turned 18 (and lived in Canada), up to `year`. */
export function tfsaRoomNeverContributed(yearTurned18: number, year: number): number {
  let total = 0;
  for (let y = Math.max(2009, yearTurned18); y <= year; y++) total += TFSA_LIMIT[y] ?? 0;
  return total;
}

const monthsBetween = (fromDay: number, toDay: number) => Math.max(0, (toDay - fromDay) / (365.25 / 12));

export function runRoom(input: RoomInput, today: string): RoomResult {
  const t = dayOf(today);
  const year = Number(today.slice(0, 4));

  // RRSP: the nearest published deadline that hasn't passed.
  const years = Object.keys(RRSP_DEADLINE).map(Number).sort((a, b) => a - b);
  const taxYear = years.find((y) => dayOf(RRSP_DEADLINE[y]) >= t) ?? null;
  const deadline = taxYear != null ? RRSP_DEADLINE[taxYear] : null;
  const daysLeft = deadline ? dayOf(deadline) - t : 0;
  const wanted = input.rrspPlanned > 0 ? input.rrspPlanned : input.rrspRoom;
  const rrspContribution = input.rrspRoom > 0 ? Math.min(wanted, input.rrspRoom) : wanted;
  const leftover = Math.max(0, input.monthlyLeftover);
  const rrspCover = deadline ? Math.min(rrspContribution, leftover * monthsBetween(t, dayOf(deadline))) : 0;

  // TFSA: room grows on January 1.
  const nextYear = year + 1;
  const nextIncrease = TFSA_LIMIT[nextYear] ?? 0;
  const tfsa = {
    room: input.tfsaRoom,
    nextDate: nextIncrease ? `${nextYear}-01-01` : null,
    nextIncrease,
    roomAfter: input.tfsaRoom + nextIncrease,
  };

  // FHSA: contributions count for the calendar year, so the deadline is December 31.
  const fhsaDeadline = `${year}-12-31`;
  const fhsaContribution = Math.min(input.fhsaRoom, FHSA_ANNUAL + FHSA_CARRYFORWARD_MAX);
  const fhsaCover = Math.min(fhsaContribution, leftover * monthsBetween(t, dayOf(fhsaDeadline) + 1));

  return {
    rrsp: {
      taxYear,
      deadline,
      daysLeft,
      contribution: rrspContribution,
      refund: refundFor(input.province, input.income, rrspContribution),
      marginalRate: input.income > 0 ? marginalRates(input.income, input.province, CURRENT_TAX_YEAR).combined : 0,
      budgetCanCover: rrspCover,
    },
    tfsa,
    fhsa: {
      room: input.fhsaRoom,
      deadline: fhsaDeadline,
      contribution: fhsaContribution,
      refund: refundFor(input.province, input.income, fhsaContribution),
      budgetCanCover: fhsaCover,
    },
  };
}
