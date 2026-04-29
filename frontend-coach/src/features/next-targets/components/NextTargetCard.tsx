import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import type { NextTarget } from '../types';

type NextTargetCardProps = {
  target: NextTarget;
};

export function NextTargetCard({ target }: NextTargetCardProps) {
  return (
    <Card
      eyebrow="Latest next target"
      title={`${target.templateName}: ${target.exercise}`}
      action={<StatusPill label={target.classification} tone="review" />}
    >
      <div className="space-y-4">
        <div className="rounded-lg bg-slate-950 p-4 text-white">
          <p className="text-sm text-slate-300">Next session target</p>
          <p className="mt-1 text-2xl font-bold">{target.target}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-md bg-teal-50 p-3">
            <p className="text-sm text-teal-800">Progression lever</p>
            <p className="font-semibold text-slate-950">{target.progressionLever}</p>
          </div>
          <div className="rounded-md bg-amber-50 p-3">
            <p className="text-sm text-amber-800">Why</p>
            <p className="font-semibold text-slate-950">{target.explanation}</p>
          </div>
        </div>
      </div>
    </Card>
  );
}

