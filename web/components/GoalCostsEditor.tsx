"use client";

import { newId } from "@/lib/budget/schema";
import { costsTotal, MAX_GOAL_COSTS, type Goal, type GoalCost } from "@/lib/goals/schema";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useMasked } from "@/lib/ui/HideAmounts";
import { formatMoney } from "@/lib/ui/money";

const num = (raw: string) => {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
};

/**
 * A goal's cost boxes (idea 50, design step 18): each cost in its own box, "Add a cost", and the
 * total, which becomes what the goal costs. Used on Your goals and on Try a new place.
 */
export function GoalCostsEditor({ t, locale, goal, onChange }: { t: Dictionary; locale: Locale; goal: Goal; onChange: (patch: Partial<Goal>) => void }) {
  const g = t.goals;
  const money = useMasked((n: number) => formatMoney(n, locale));
  const costs = goal.costs ?? [];
  const save = (next: GoalCost[]) => onChange({ costs: next, target: costsTotal(next) });
  const set = (id: string, patch: Partial<GoalCost>) => save(costs.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  return (
    <fieldset className="goal-costs" data-testid={`goal-costs-${goal.id}`}>
      <legend>{g.costsHeading}</legend>
      {costs.map((c) => (
        <div key={c.id} className="form-grid">
          <label>
            {g.costName}
            <input type="text" maxLength={40} value={c.name} onChange={(e) => set(c.id, { name: e.target.value })} />
          </label>
          <label>
            {`${g.costAmount}: ${c.name}`}
            <input type="number" inputMode="decimal" min={0} step={50} value={c.amount || ""} onChange={(e) => set(c.id, { amount: num(e.target.value) })} />
          </label>
          <div className="self-end">
            <button type="button" className="btn secondary" onClick={() => save(costs.filter((x) => x.id !== c.id))} aria-label={`${g.costRemove}: ${c.name}`}>
              {g.costRemove}
            </button>
          </div>
        </div>
      ))}
      {costs.length < MAX_GOAL_COSTS && (
        <button type="button" className="btn secondary" onClick={() => save([...costs, { id: newId(), name: g.costNew, amount: 0 }])}>
          {g.costAdd}
        </button>
      )}
      <p className="goal-costs-total" data-testid={`goal-costs-total-${goal.id}`}>
        {g.costsTotal} <strong className="num">{money(costsTotal(costs))}</strong>
      </p>
    </fieldset>
  );
}
