'use client';

import * as React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Label,
  Pie,
  PieChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import type { Participant, StaffMember } from '@/types';
import { buildDistributionRows } from './analytics-helpers';

const PALETTE = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
];

function slugKey(label: string, index: number): string {
  const clean = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return clean || `item-${index}`;
}

function EmptyChartState({ loading, message = 'No records yet.' }: { loading: boolean; message?: string }) {
  return (
    <p
      role={loading ? 'status' : undefined}
      className="flex h-[260px] items-center justify-center text-sm text-muted-foreground"
    >
      {loading ? 'Loading live data…' : message}
    </p>
  );
}

/**
 * Donut Center Stats (ReUI c-chart-19 / c-chart-20)
 * Part-to-whole breakdown of participant attendance statuses with present % in the center.
 */
export function AttendanceDonutChart({
  participants,
  loading,
}: {
  participants: Participant[];
  loading: boolean;
}) {
  const { data, config, presentRate, total } = React.useMemo(() => {
    const rows = buildDistributionRows(participants.map((p) => p.status));
    const totalCount = participants.length;
    const presentCount = participants.filter(
      (p) => p.status === 'Present' || p.status === 'Present On Account',
    ).length;
    const rate = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

    const chartConfig: ChartConfig = {
      count: { label: 'Delegates' },
    };
    const chartData = rows.map((row, idx) => {
      const key = slugKey(row.label, idx);
      const color = PALETTE[idx % PALETTE.length];
      chartConfig[key] = { label: row.label, color };
      return {
        key,
        name: row.label,
        count: row.count,
        percent: Math.round(row.percent),
        fill: color,
      };
    });
    return { data: chartData, config: chartConfig, presentRate: rate, total: totalCount };
  }, [participants]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Participant attendance</CardTitle>
        <CardDescription>Live share of delegates across every attendance status.</CardDescription>
      </CardHeader>
      <CardContent>
        {loading || !data.length ? (
          <EmptyChartState loading={loading} />
        ) : (
          <div className="space-y-4">
            <ChartContainer config={config} className="mx-auto aspect-auto h-[250px] w-full">
              <PieChart>
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      nameKey="key"
                      hideLabel
                      formatter={(value, _name, item) => (
                        <div className="flex w-full items-center justify-between gap-4">
                          <span className="text-muted-foreground">{item.payload.name}</span>
                          <span className="font-mono font-semibold tabular-nums text-foreground">
                            {Number(value).toLocaleString()} ({item.payload.percent}%)
                          </span>
                        </div>
                      )}
                    />
                  }
                />
                <Pie
                  data={data}
                  dataKey="count"
                  nameKey="key"
                  innerRadius={68}
                  outerRadius={96}
                  paddingAngle={3}
                  cornerRadius={6}
                  strokeWidth={2}
                >
                  {data.map((entry) => (
                    <Cell key={entry.key} fill={entry.fill} />
                  ))}
                  <Label
                    content={({ viewBox }) => {
                      if (viewBox && 'cx' in viewBox && 'cy' in viewBox) {
                        return (
                          <text
                            x={viewBox.cx}
                            y={viewBox.cy}
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            <tspan
                              x={viewBox.cx}
                              y={(viewBox.cy || 0) - 6}
                              className="fill-foreground text-3xl font-bold tabular-nums"
                            >
                              {presentRate}%
                            </tspan>
                            <tspan
                              x={viewBox.cx}
                              y={(viewBox.cy || 0) + 18}
                              className="fill-muted-foreground text-xs"
                            >
                              Present ({total})
                            </tspan>
                          </text>
                        );
                      }
                      return null;
                    }}
                  />
                </Pie>
              </PieChart>
            </ChartContainer>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs">
              {data.map((item) => (
                <div key={item.key} className="flex items-center gap-1.5">
                  <span
                    className="size-2.5 shrink-0 rounded-[3px]"
                    style={{ backgroundColor: item.fill }}
                    aria-hidden="true"
                  />
                  <span className="text-muted-foreground">{item.name}</span>
                  <span className="font-semibold tabular-nums">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Radial Scores (ReUI c-chart-25)
 * 3 radial percentage tracks on a 0-100 scale for conference readiness.
 */
export function ConferenceReadinessRadialChart({
  participants,
  staff,
  loading,
}: {
  participants: Participant[];
  staff: StaffMember[];
  loading: boolean;
}) {
  const { data, config } = React.useMemo(() => {
    const presentDelegates = participants.filter(
      (p) => p.status === 'Present' || p.status === 'Present On Account',
    ).length;
    const delegateRate = participants.length
      ? Math.round((presentDelegates / participants.length) * 100)
      : 0;

    const onDutyStaff = staff.filter((m) => m.status === 'On Duty').length;
    const staffRate = staff.length ? Math.round((onDutyStaff / staff.length) * 100) : 0;

    const allCommittees = new Set(participants.map((p) => p.committee).filter(Boolean));
    const activeCommittees = new Set(
      participants
        .filter((p) => p.status === 'Present' || p.status === 'Present On Account')
        .map((p) => p.committee)
        .filter(Boolean),
    );
    const committeeRate = allCommittees.size
      ? Math.round((activeCommittees.size / allCommittees.size) * 100)
      : 0;

    const chartData = [
      {
        key: 'committees',
        label: 'Active Committees',
        detail: `${activeCommittees.size} / ${allCommittees.size}`,
        score: committeeRate,
        fill: 'hsl(var(--chart-3))',
      },
      {
        key: 'staff',
        label: 'Staff On Duty',
        detail: `${onDutyStaff} / ${staff.length}`,
        score: staffRate,
        fill: 'hsl(var(--chart-2))',
      },
      {
        key: 'delegates',
        label: 'Delegates Present',
        detail: `${presentDelegates} / ${participants.length}`,
        score: delegateRate,
        fill: 'hsl(var(--chart-1))',
      },
    ];

    const chartConfig: ChartConfig = {
      score: { label: 'Rate (%)' },
      delegates: { label: 'Delegates Present', color: 'hsl(var(--chart-1))' },
      staff: { label: 'Staff On Duty', color: 'hsl(var(--chart-2))' },
      committees: { label: 'Active Committees', color: 'hsl(var(--chart-3))' },
    };

    return { data: chartData, config: chartConfig };
  }, [participants, staff]);

  const hasAny = participants.length > 0 || staff.length > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Conference readiness</CardTitle>
        <CardDescription>Live percentage scores across delegates, staff, and committees.</CardDescription>
      </CardHeader>
      <CardContent>
        {loading || !hasAny ? (
          <EmptyChartState loading={loading} />
        ) : (
          <div className="space-y-4">
            <ChartContainer config={config} className="mx-auto aspect-auto h-[250px] w-full">
              <RadialBarChart
                data={data}
                innerRadius="28%"
                outerRadius="95%"
                startAngle={90}
                endAngle={-270}
              >
                <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      nameKey="key"
                      hideLabel
                      formatter={(value, _name, item) => (
                        <div className="flex w-full items-center justify-between gap-4">
                          <span className="text-muted-foreground">{item.payload.label}</span>
                          <span className="font-mono font-semibold tabular-nums text-foreground">
                            {value}% ({item.payload.detail})
                          </span>
                        </div>
                      )}
                    />
                  }
                />
                <RadialBar dataKey="score" background cornerRadius={8} />
              </RadialBarChart>
            </ChartContainer>

            <div className="grid grid-cols-3 gap-2 text-center">
              {[...data].reverse().map((item) => (
                <div key={item.key} className="rounded-lg border bg-muted/30 px-2 py-2">
                  <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: item.fill }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </div>
                  <p className="mt-1 text-lg font-semibold tabular-nums">{item.score}%</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Multi-Dataset Gradient Bars (ReUI c-chart-2 / c-chart-7)
 * Compares Present vs. Total delegates across the largest committees.
 */
export function CommitteeAttendanceBarChart({
  participants,
  loading,
}: {
  participants: Participant[];
  loading: boolean;
}) {
  const data = React.useMemo(() => {
    const map = new Map<string, { committee: string; total: number; present: number }>();
    for (const p of participants) {
      const name = p.committee || 'Unassigned';
      const entry = map.get(name) ?? { committee: name, total: 0, present: 0 };
      entry.total += 1;
      if (p.status === 'Present' || p.status === 'Present On Account') {
        entry.present += 1;
      }
      map.set(name, entry);
    }
    return [...map.values()]
      .sort((a, b) => b.total - a.total || a.committee.localeCompare(b.committee))
      .slice(0, 8);
  }, [participants]);

  const config: ChartConfig = {
    total: { label: 'Registered', color: 'hsl(var(--chart-4))' },
    present: { label: 'Present', color: 'hsl(var(--chart-1))' },
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Attendance by committee</CardTitle>
        <CardDescription>Present delegates compared to registered totals (top 8 committees).</CardDescription>
      </CardHeader>
      <CardContent>
        {loading || !data.length ? (
          <EmptyChartState loading={loading} />
        ) : (
          <ChartContainer config={config} className="aspect-auto h-[280px] w-full">
            <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 4 }}>
              <defs>
                <linearGradient id="committeePresentGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity={0.45} />
                </linearGradient>
                <linearGradient id="committeeTotalGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--chart-4))" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="hsl(var(--chart-4))" stopOpacity={0.2} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="committee"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={(value: string) =>
                  value.length > 10 ? `${value.slice(0, 9)}…` : value
                }
              />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="total" fill="url(#committeeTotalGrad)" radius={[6, 6, 0, 0]} maxBarSize={28} />
              <Bar dataKey="present" fill="url(#committeePresentGrad)" radius={[6, 6, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Horizontal Bars (ReUI c-chart-12)
 * Compares On Duty vs. Total staff across teams (clean horizontal layout for team labels).
 */
export function StaffTeamHorizontalBarChart({
  staff,
  loading,
}: {
  staff: StaffMember[];
  loading: boolean;
}) {
  const data = React.useMemo(() => {
    const map = new Map<string, { team: string; total: number; onDuty: number }>();
    for (const member of staff) {
      const name = member.team || 'Unassigned';
      const entry = map.get(name) ?? { team: name, total: 0, onDuty: 0 };
      entry.total += 1;
      if (member.status === 'On Duty') entry.onDuty += 1;
      map.set(name, entry);
    }
    return [...map.values()]
      .sort((a, b) => b.total - a.total || a.team.localeCompare(b.team))
      .slice(0, 8);
  }, [staff]);

  const config: ChartConfig = {
    total: { label: 'Total staff', color: 'hsl(var(--chart-5))' },
    onDuty: { label: 'On duty', color: 'hsl(var(--chart-2))' },
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Staff coverage by team</CardTitle>
        <CardDescription>On-duty staff versus total headcount per team.</CardDescription>
      </CardHeader>
      <CardContent>
        {loading || !data.length ? (
          <EmptyChartState loading={loading} />
        ) : (
          <ChartContainer config={config} className="aspect-auto h-[280px] w-full">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
            >
              <CartesianGrid horizontal={false} strokeDasharray="3 3" />
              <XAxis type="number" hide />
              <YAxis
                dataKey="team"
                type="category"
                tickLine={false}
                axisLine={false}
                width={110}
                tickFormatter={(value: string) =>
                  value.length > 14 ? `${value.slice(0, 13)}…` : value
                }
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="total" fill="hsl(var(--chart-5))" fillOpacity={0.35} radius={[0, 6, 6, 0]} barSize={14} />
              <Bar dataKey="onDuty" fill="hsl(var(--chart-2))" radius={[0, 6, 6, 0]} barSize={14} />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
