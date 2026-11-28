'use client';

import { useEffect, useState } from 'react';
import { saveCheckedActions, loadCheckedActions } from '@/lib/storage';
import type { Action } from '@/lib/schemas';

interface ActionCardProps {
  action: Action;
}

const costLabel: Record<Action['cost'], string> = { free: 'Free', low: 'Low cost', medium: 'Medium cost' };
const effortLabel: Record<Action['effort'], string> = { easy: 'Easy', moderate: 'Moderate', hard: 'Hard' };
const impactColor: Record<string, string> = { high: 'text-green-700 dark:text-green-300', medium: 'text-yellow-700 dark:text-yellow-300', low: 'text-blue-700 dark:text-blue-300', none: 'text-[var(--color-muted)]' };

export default function ActionCard({ action }: ActionCardProps) {
  const [checked, setChecked] = useState(false);
  const checkboxId = `action-${action.id}`;

  useEffect(() => {
    const ids = loadCheckedActions();
    setChecked(ids.includes(action.id));
  }, [action.id]);

  const toggle = () => {
    setChecked(prev => {
      const next = !prev;
      const ids = loadCheckedActions();
      const updated = next ? [...new Set([...ids, action.id])] : ids.filter(id => id !== action.id);
      saveCheckedActions(updated);
      return next;
    });
  };

  return (
    <div
      className={`rounded-xl border p-4 transition-colors ${checked ? 'border-green-400 bg-green-50 dark:bg-green-950/30' : 'border-[var(--color-border)] bg-[var(--color-background)]'}`}
    >
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <div className="mt-0.5 shrink-0">
          <input
            id={checkboxId}
            type="checkbox"
            checked={checked}
            onChange={toggle}
            className="h-5 w-5 rounded accent-[var(--color-primary)]"
            aria-label={`Mark "${action.title}" as done`}
          />
        </div>

        <div className="min-w-0 flex-1">
          <label
            htmlFor={checkboxId}
            className={`block cursor-pointer font-semibold text-sm leading-snug ${checked ? 'line-through opacity-60' : ''}`}
          >
            {action.title}
          </label>

          <p className="mt-1 text-sm text-[var(--color-muted)]">{action.why}</p>

          {/* Impact estimate */}
          <p className="mt-2 text-xs italic text-[var(--color-muted)]">
            💡 {action.impact.estimate}
          </p>

          {/* Tags */}
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-[var(--color-card)] border border-[var(--color-border)] px-2.5 py-1 text-xs">
              {costLabel[action.cost]}
            </span>
            <span className="rounded-full bg-[var(--color-card)] border border-[var(--color-border)] px-2.5 py-1 text-xs">
              {effortLabel[action.effort]}
            </span>
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${impactColor[action.impact.exposure]}`}>
              Exposure impact: {action.impact.exposure}
            </span>
            {action.impact.emissions !== 'none' && (
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${impactColor[action.impact.emissions]}`}>
                Emissions: {action.impact.emissions}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
