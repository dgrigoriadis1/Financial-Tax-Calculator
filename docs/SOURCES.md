# Official sources for Anna's numbers

The tester checks every tax figure, rate or limit against one of these before
a pull request is ready, and records the exact page in the test or PR. A
figure with no official source is a defect.

| Topic | Source |
| --- | --- |
| Federal brackets, lowest rate, provincial lowest rates (2025) | CRA, "Income tax rates and income thresholds" (payroll): https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/income-tax/reducing-remuneration-subject-income-tax.html |
| Federal basic personal amount and its reduction | CRA, line 30000: https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-30000-basic-personal-amount.html |
| Federal credits, worksheets, provincial forms (428) | CRA, 2025 General income tax and benefit package (5000-G and province packages) |
| Provincial brackets and basic personal amounts by year | CRA, T4127 Payroll Deductions Formulas, Table 8.1 and provincial tables, for the matching tax year. 2027: 124th edition, https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4127-payroll-deductions-formulas/t4127-jan/t4127-jan-payroll-deductions-formulas-computer-programs.html; 2026: 123rd edition, archived Dec 2026 at https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/payroll-deductions-t4127-payroll-deductions-formulas/t4127-jul-123rd-edition-effective-july-1-2026/t4127-jul-payroll-deductions-formulas.html |
| Federal indexed amounts for the next year (brackets, credits, CCB, groceries benefit, CWB, TFSA) | CRA, "Indexation adjustment for personal income tax and benefit amounts": https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html |
| Québec rates, basic personal amount, solidarity credit, work premium | Revenu Québec, TP-1 guide for the matching year; for the next year, Québec Finance's "Parameters of the Personal Income Tax System" (2027: https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/finances/publications-adm/parametres/AUTEN_IncomeTax2027.pdf) and Revenu Québec's "Principal Changes" for employers (2027: https://www.revenuquebec.ca/en/businesses/source-deductions-and-employer-contributions/employers-principal-changes-for-2027/) |
| CPP and EI maximums | CRA, CPP contribution rates and maximums; EI premium rates and maximums |
| QPP and QPIP maximums | Retraite Québec; Conseil de gestion de l'assurance parentale |
| EI maternity and parental benefits (rates, weekly maximums, weeks, waiting week) | Service Canada, "How much you could receive": https://www.canada.ca/en/services/benefits/ei/ei-maternity-adoption-parental/benefit-amount.html; ESDC Digest chapter 12.2.6 |
| QPIP benefits (plans, rates, weeks, maximum insurable earnings) | Québec.ca, QPIP "Choice of Plan" and "How Is the Benefit Amount Determined" pages |
| Credit picture: what a credit score is built from, its 300 to 900 scale (read Dec 22, 2026) | FCAC, "Credit report and score basics" (modified 2026-07-01): https://www.canada.ca/en/financial-consumer-agency/services/credit-reports-score/credit-report-score-basics.html; TransUnion Canada, "Do you know your credit score?" (modified 2026-10-19): https://www.transunion.ca/consumer/credit-score |
| Credit picture: score bands (read Dec 22, 2026) | Equifax Canada, "What is a good credit score?": https://www.equifax.ca/personal/education/credit-score/articles/-/learn/what-is-a-good-credit-score/ (French band names: Equifax Canada, "Qu'est-ce qu'un pointage de crédit?": https://www.equifax.ca/fr/personnel/education/cote-de-credit/articles/-/learn/quest-ce-que-score-de-credit/) |
| Credit picture: free credit reports (read Dec 22, 2026) | FCAC, "Getting your credit report and credit score" (modified 2026-11-04): https://www.canada.ca/en/financial-consumer-agency/services/credit-reports-score/order-credit-report.html; Equifax Canada free credit report: https://www.equifax.ca/personal/products/equifax-consumer-credit-report/; TransUnion Canada free credit report: https://www.transunion.ca/consumer/consumer-disclosure |
| Notice of assessment: how to get it from your CRA account, what it shows (account summary, tax assessment summary, RRSP deduction limit and available contribution room statement), read Dec 22, 2026 (`web/lib/notice/`) | CRA, "Notices of assessment - NOA or NOR" (modified 2025-07-09): https://www.canada.ca/en/services/taxes/income-tax/personal-income-tax/after-you-file/noa-nor.html; CRA, "What to do with unused RRSP, PRPP or SPP contributions": https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/contributing-a-rrsp-prpp/what-unused-rrsp-prpp-contributions.html; sign in: https://www.canada.ca/en/revenue-agency/services/e-services/cra-login-services.html |
| Notice of assessment: credit and deduction lines it checks, read Dec 22, 2026 (`web/lib/notice/credits.ts`) | CRA line pages under https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/: line 21200 (modified 2026-01-20), 31260, 31900, 32300, lines 33099 and 33199, 34900, and 45300 (Canada workers benefit, how much you can get) |
| Rainy day fund: 3 to 6 months of regular expenses or of income, and $5 a week is $260 after a year (read Dec 22, 2026; `web/lib/rainy/schema.ts`) | FCAC, "Setting up an emergency fund" (modified 2026-11-24): https://www.canada.ca/en/financial-consumer-agency/services/savings-investments/setting-up-emergency-funds.html (French: https://www.canada.ca/fr/agence-consommation-matiere-financiere/services/epargnes-investissements/etablir-fonds-durgence.html) |
| Brokerage currency conversion rates, account fees and cash rates (read Dec 22, 2026; `web/lib/fx/engine.ts`, `web/lib/brokerage/engine.ts`) | Each brokerage's own pricing page: Wealthsimple fee schedule for trade accounts, https://www.wealthsimple.com/en-ca/legal/fees/trade; Questrade pricing, https://www.questrade.com/pricing-fees, and transaction fees, https://www.questrade.com/pricing/self-directed-commissions-plans-fees/transaction; RBC Direct Investing, https://www.rbcdirectinvesting.com/pricing/; National Bank Direct Brokerage, https://www.nbc.ca/en/direct-brokerage/pricing.html; CIBC Investor's Edge, https://www.investorsedge.cibc.com/en/pricing.html; TD Direct Investing, https://www.td.com/ca/en/investing/direct-investing/pricing (its FX tier page didn't load; BMO InvestorLine and Scotia iTrade pages answered not found, so their figures are typed by the person) |
| Montréal welcome tax brackets 2027 (read Dec 23, 2026) | Ville de Montréal, "How property transfer duties are calculated" (updated Nov 24, 2026): https://montreal.ca/en/articles/how-property-transfer-duties-are-calculated-9279 |
| Québec base transfer duty brackets 2027 (read Dec 23, 2026) | Gouvernement du Québec, "Droits sur les mutations immobilières": https://www.quebec.ca/gouvernement/gestion-municipale/finances-fiscalite-municipales/fiscalite/droits-mutations-immobilieres |
| Ontario land transfer tax and first-time refund (read Dec 23, 2026) | Ontario Ministry of Finance: https://www.ontario.ca/document/land-transfer-tax/calculating-land-transfer-tax and https://www.ontario.ca/document/land-transfer-tax/land-transfer-tax-refunds-first-time-homebuyers (updated Dec 3, 2026) |
| B.C. property transfer tax and first-time exemption (read Dec 23, 2026) | Government of B.C.: https://www2.gov.bc.ca/gov/content/taxes/property-taxes/property-transfer-tax and https://www2.gov.bc.ca/gov/content/taxes/property-taxes/property-transfer-tax/exemptions/first-time-home-buyers/current-amount (updated Dec 3, 2025) |
| Home buyers' amount, federal (read Dec 23, 2026) | CRA, line 31270: https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31270-home-buyers-amount.html |
| Québec home buyers' tax credit and access to homeownership credit (read Dec 23, 2026) | Revenu Québec: https://www.revenuquebec.ca/en/citizens/tax-credits/home-buyers-tax-credit/ |

Credit cards: only the issuer's own product page for that card (fees, income requirement, earn rates and caps, welcome offer and its end date, perks, foreign transaction fee), never comparison or affiliate sites. Reward program values are Anna's documented estimates.

Also official for non-tax figures: Finance Canada and provincial budgets, the Bank of Canada (policy rate, exchange rates), Statistics Canada (inflation), and banks' and card issuers' own published rates and fees. Reputable news only tells you something changed; confirm it on the official page.

Media credits (photos and clips Anna shows, with their licences): `docs/CREDITS.md`. The opening's background footage is from Pexels, under the Pexels licence (https://www.pexels.com/license/, checked Dec 22, 2026): clips 8421355, 8345809 and 7645744.

## When each set was last checked

| Set | Last checked | Re-check when |
| --- | --- | --- |
| Federal brackets, basic personal amount (2025) | Dec 14, 2026 | Federal budget or fall statement; each January |
| Provincial brackets and basic personal amounts (2025) | Dec 14, 2026 | Each provincial budget; each January |
| CPP/QPP, EI, QPIP maximums and rates (2025) | Dec 14, 2026 | Each November, when CRA and Revenu Québec publish next year's figures |
| Federal credits (employment amount, medical threshold, dues) (2025) | Dec 14, 2026 | Federal budget; each January |
| 2026 and 2027 federal and provincial brackets, basic amounts, credits, CPP/CPP2, EI, QPP, QPIP (`web/lib/tax/years.ts`) | Dec 22, 2026 (all confirmed) | Each budget; each November; January for the NB428 and AB428 forms |
| 2027 Québec work premium (`QC_WORK_PREMIUM_BY_YEAR`) | Dec 22, 2026 (corrected: $1,244.91, reduced above $13,132) | Each December, when Québec Finance publishes the next year's parameters |
| Provincial medical thresholds: B.C., Ontario, Saskatchewan, NL, Manitoba 2026 | Dec 22, 2026 (confirmed; 2027 not yet published by Ontario, Saskatchewan or NL, so 2027 carries 2026; B.C. frozen 2027 to 2030) | January, and each provincial budget |
| New Brunswick and Alberta medical thresholds 2026 and 2027 (worked out from 2025 forms and each province's index rate) | Dec 22, 2026 (index rates confirmed in T4127 124th edition; 2026 NB428 and AB428 not yet published) | January, when CRA publishes the 2026 forms |
| TFSA, RRSP, FHSA limits and the RRSP deadline (`web/lib/room/limits.ts`) | Dec 22, 2026 (2027 TFSA $7,500, RRSP $35,390, 2028 RRSP $36,390 confirmed) | Each November; after each federal budget |
| Benefits July 2026 to June 2027 first read Dec 14 (groceries benefit, CCB, CWB 2025, OEPTC, Ontario sales tax credit, NOEC, Québec solidarity) | Dec 22, 2026 (all confirmed) | Each July (new benefit year) and each budget |
| EI and QPIP parental benefits (2026; QPIP earnings cap 2027 too) | Dec 21, 2026 | Each November or December, when Service Canada and Québec publish next year's figures |
| Credit picture (score factors, 300 to 900 scale, Equifax bands, free report pages; `web/lib/credit/estimate.ts`) | Dec 22, 2026 | When FCAC, Equifax or TransUnion update those pages; each January |
| Brokerage conversion rates, account fees and cash rates (`lib/fx`, `lib/brokerage`) | Dec 22, 2026 | Each quarter, and whenever a brokerage announces a pricing change |
| Rainy day fund default (FCAC 3 to 6 months, $5 a week example; `lib/rainy/schema.ts`) | Dec 22, 2026 | When FCAC updates the page; each January |
| Average rents (CMHC Rental Market Survey, October 2026; `web/lib/housing/rents.ts`) | Dec 23, 2026 | Each December, when CMHC publishes the next survey's tables |
| Mortgage rules (FCAC minimum down payment, CMHC insurance premiums) and the posted 5-year rate (StatCan 34-10-0145-01; `web/lib/housing/mortgage.ts`) | Dec 23, 2026 | Rules: when FCAC or CMHC update their pages; rate: monthly |
| Credit card data | Weekly, by the data steward | Every Monday; also whenever an issuer announces a change |
| Donation rates, refundable credits | Not yet (original calculator's values) | Next audit |

Rules: always look the figure up live; never from memory, older code or a third-party calculator. Use the page for the tax year the calculator says it covers, and when a
year's figures change mid-year (as the federal lowest rate did on July 1,
2025), use the full-year rate CRA publishes for returns.
