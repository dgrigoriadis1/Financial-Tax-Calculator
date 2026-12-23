import type { DebtKind } from "./schema";

/** Debts with a limit you borrow against and repay as you go: a card, a line of credit or a home equity line. */
export const isRevolving = (k: DebtKind) => k === "card" || k === "line" || k === "heloc";
/** The four kinds the credit bureaus count in credit mix: a HELOC is a line, every term loan a loan. */
export type CreditKind = "card" | "line" | "loan" | "mortgage";
export const creditKind = (k: DebtKind): CreditKind => (k === "card" || k === "mortgage" ? k : k === "line" || k === "heloc" ? "line" : "loan");
