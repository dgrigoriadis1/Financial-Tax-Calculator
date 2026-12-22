# Official sources for Anna's numbers

The tester checks every tax figure, rate or limit against one of these before
a pull request is ready, and records the exact page in the test or PR. A
figure with no official source is a defect.

| Topic | Source |
| --- | --- |
| Federal brackets, lowest rate, provincial lowest rates (2025) | CRA, "Income tax rates and income thresholds" (payroll): https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/income-tax/reducing-remuneration-subject-income-tax.html |
| Federal basic personal amount and its reduction | CRA, line 30000: https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-30000-basic-personal-amount.html |
| Federal credits, worksheets, provincial forms (428) | CRA, 2025 General income tax and benefit package (5000-G and province packages) |
| Provincial brackets and basic personal amounts by year | CRA, T4127 Payroll Deductions Formulas, Table 8.1 and provincial tables, for the matching tax year |
| Québec rates, basic personal amount, solidarity credit, work premium | Revenu Québec, TP-1 guide for the matching year |
| CPP and EI maximums | CRA, CPP contribution rates and maximums; EI premium rates and maximums |
| QPP and QPIP maximums | Retraite Québec; Conseil de gestion de l'assurance parentale |
| EI maternity and parental benefits (rates, weekly maximums, weeks, waiting week) | Service Canada, "How much you could receive": https://www.canada.ca/en/services/benefits/ei/ei-maternity-adoption-parental/benefit-amount.html; ESDC Digest chapter 12.2.6 |
| QPIP benefits (plans, rates, weeks, maximum insurable earnings) | Québec.ca, QPIP "Choice of Plan" and "How Is the Benefit Amount Determined" pages |
| Credit picture: what a credit score is built from, its 300 to 900 scale (read Dec 22, 2026) | FCAC, "Credit report and score basics" (modified 2026-07-01): https://www.canada.ca/en/financial-consumer-agency/services/credit-reports-score/credit-report-score-basics.html; TransUnion Canada, "Do you know your credit score?" (modified 2026-10-19): https://www.transunion.ca/consumer/credit-score |
| Credit picture: score bands (read Dec 22, 2026) | Equifax Canada, "What is a good credit score?": https://www.equifax.ca/personal/education/credit-score/articles/-/learn/what-is-a-good-credit-score/ (French band names: Equifax Canada, "Qu'est-ce qu'un pointage de crédit?": https://www.equifax.ca/fr/personnel/education/cote-de-credit/articles/-/learn/quest-ce-que-score-de-credit/) |
| Credit picture: free credit reports (read Dec 22, 2026) | FCAC, "Getting your credit report and credit score" (modified 2026-11-04): https://www.canada.ca/en/financial-consumer-agency/services/credit-reports-score/order-credit-report.html; Equifax Canada free credit report: https://www.equifax.ca/personal/products/equifax-consumer-credit-report/; TransUnion Canada free credit report: https://www.transunion.ca/consumer/consumer-disclosure |

Credit cards: only the issuer's own product page for that card (fees, income requirement, earn rates and caps, welcome offer and its end date, perks, foreign transaction fee), never comparison or affiliate sites. Reward program values are Anna's documented estimates.

Also official for non-tax figures: Finance Canada and provincial budgets, the Bank of Canada (policy rate, exchange rates), Statistics Canada (inflation), and banks' and card issuers' own published rates and fees. Reputable news only tells you something changed; confirm it on the official page.

## When each set was last checked

| Set | Last checked | Re-check when |
| --- | --- | --- |
| Federal brackets, basic personal amount (2025) | Dec 14, 2026 | Federal budget or fall statement; each January |
| Provincial brackets and basic personal amounts (2025) | Dec 14, 2026 | Each provincial budget; each January |
| CPP/QPP, EI, QPIP maximums and rates (2025) | Dec 14, 2026 | Each November, when CRA and Revenu Québec publish next year's figures |
| Federal credits (employment amount, medical threshold, dues) (2025) | Dec 14, 2026 | Federal budget; each January |
| EI and QPIP parental benefits (2026; QPIP earnings cap 2027 too) | Dec 21, 2026 | Each November or December, when Service Canada and Québec publish next year's figures |
| Credit picture (score factors, 300 to 900 scale, Equifax bands, free report pages; `web/lib/credit/estimate.ts`) | Dec 22, 2026 | When FCAC, Equifax or TransUnion update those pages; each January |
| Credit card data | Weekly, by the data steward | Every Monday; also whenever an issuer announces a change |
| Donation rates, refundable credits | Not yet (original calculator's values) | Next audit |

Rules: always look the figure up live; never from memory, older code or a third-party calculator. Use the page for the tax year the calculator says it covers, and when a
year's figures change mid-year (as the federal lowest rate did on July 1,
2025), use the full-year rate CRA publishes for returns.
