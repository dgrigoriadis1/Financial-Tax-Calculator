# Anna MVP: one profile, tools that talk to each other

Free first, MVP first (Dimitri, Dec 14, 2026). This map came from the
strategy review on Dec 14; the team builds toward it. No pricing work.

## One product

Dimitri, Dec 14: Anna should feel like one cohesive product, not separate
websites mixed together. The dashboard is the hub that brings it together;
every tool shares the layout, the profile and the components.

## The core idea

You enter your details once, in one shared profile, and every tool reads
it. One change (a raise, new rent) updates every tool. Nobody retypes.

## The tools and what each passes on

| Tool | State | Reads from the profile | Passes on |
| --- | --- | --- | --- |
| 1. Tax and take-home | Live (tax calculator) | Province, income, deductions | Pay per payday to the budget; marginal tax rate to the RRSP check and card optimizer |
| 2. Living budget | In main (`/budget`) | Pay from tool 1, bills, coming-up expenses | Spending by category to the card optimizer; monthly surplus to the RRSP/TFSA check |
| 3. Card optimizer | Live | Spending by category from tool 2, current card | Yearly rewards gap, also as pre-tax pay |
| 4. RRSP, TFSA and FHSA room | In main (`/tools/savings-room`) | Income and room from the notice of assessment | Room left, deadlines, refund from a contribution |
| 5. Dashboard | In review (`/dashboard`) | Everything above | One "Anna found $X a year" figure with its math, plus a "coming up" list |

The money check (in main) is the first version of tool 5, built from tools
1 and 3 with typed-in answers. Once the profile exists, it reads the
profile instead.

## Done when

Someone fills in their details once, uses three tools without retyping
anything, and sees one real figure that draws on more than one tool.

## How we'll know it works

- They try a second tool.
- They come back after 30 days.

Both are counted only with consent and without personal data.

## Order

1. Shared profile (signed-in users; RLS so only you can read yours; also
   works without an account by keeping it in your browser).
2. Tax calculator, money check and card optimizer read the profile.
3. Living budget on top of the profile.
4. RRSP, TFSA and FHSA room.
5. Dashboard.
