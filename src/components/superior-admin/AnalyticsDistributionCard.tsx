'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { buildDistributionRows } from './analytics-helpers';

interface AnalyticsDistributionCardProps {
  title: string;
  description: string;
  values: string[];
  loading: boolean;
}

export function AnalyticsDistributionCard({ title, description, values, loading }: AnalyticsDistributionCardProps) {
  const rows = buildDistributionRows(values);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p role="status" className="py-10 text-sm text-muted-foreground">
            Loading live data...
          </p>
        ) : rows.length ? (
          <ul className="space-y-5">
            {rows.map(({ label, count, percent }) => (
              <li key={label}>
                <div className="mb-2 flex justify-between gap-4 text-sm">
                  <span>{label}</span>
                  <span className="font-semibold tabular-nums">
                    {count} <span className="font-normal text-muted-foreground">/ {Math.round(percent)}%</span>
                  </span>
                </div>
                <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-10 text-sm text-muted-foreground">No records yet.</p>
        )}
      </CardContent>
    </Card>
  );
}
