/**
 * Registered savings limits and deadlines, from the CRA. Re-check each January
 * and after every federal budget (CLAUDE.md: official sources, link and date).
 *
 * - RRSP and TFSA dollar limits: "MP, DB, RRSP, DPSP, ALDA, TFSA limits, YMPE
 *   and the YAMPE", date modified 2026-12-01, read Dec 14 and again Dec 19, 2026 (2028 RRSP limit added).
 *   https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html
 * - RRSP deadline: "March 1, 2027 is the deadline for contributing to an RRSP
 *   for the 2026 tax year." FHSA: contributions made by December 31 count for
 *   that year. Date modified 2026-11-17, read Dec 14, 2026.
 *   https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/important-dates-rrsp-rrif-rdsp.html
 * - FHSA: $8,000 a year plus up to $8,000 carried forward, $40,000 lifetime.
 *   Date modified 2026-02-05, read Dec 14, 2026.
 *   https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/definitions.html
 */

export const LIMITS_SOURCE = "https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html";
export const DATES_SOURCE = "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/important-dates-rrsp-rrif-rdsp.html";
export const FHSA_SOURCE = "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/definitions.html";
export const CHECKED_ON = "2026-12-14";

export const RRSP_DOLLAR_LIMIT: Record<number, number> = { 2025: 32490, 2026: 33810, 2027: 35390, 2028: 36390 };

/** Contributions made up to and including this date can be deducted for the tax year. Only CRA-published years are listed. */
export const RRSP_DEADLINE: Record<number, string> = { 2026: "2027-03-01" };

export const TFSA_LIMIT: Record<number, number> = {
  2009: 5000, 2010: 5000, 2011: 5000, 2012: 5000, 2013: 5500, 2014: 5500, 2015: 10000, 2016: 5500, 2017: 5500,
  2018: 5500, 2019: 6000, 2020: 6000, 2021: 6000, 2022: 6000, 2023: 6500, 2024: 7000, 2025: 7000, 2026: 7000, 2027: 7500,
};

export const FHSA_ANNUAL = 8000;
export const FHSA_CARRYFORWARD_MAX = 8000;
export const FHSA_LIFETIME = 40000;
