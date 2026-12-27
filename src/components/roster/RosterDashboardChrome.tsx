'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Calendar, Filter, Layers, Loader2, Trash2 } from 'lucide-react';
import type { RosterStatusOption } from './RosterStatusSubmenu';

interface RosterAuthGuardViewProps {
  isLoading: boolean;
  redirectPath: string;
}

export function RosterAuthGuardView({ isLoading, redirectPath }: RosterAuthGuardViewProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
        <p className="mt-4 text-muted-foreground">Verifying authentication...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-4 text-center">
      <p className="text-muted-foreground">Sign in to access this workspace.</p>
      <Button asChild>
        <Link href={`/auth/login?redirect=${encodeURIComponent(redirectPath)}`}>Go to Sign In</Link>
      </Button>
    </div>
  );
}

interface RosterDashboardHeaderProps {
  title: string;
  description?: string;
  actionsMenuContent: React.ReactNode;
}

export function RosterDashboardHeader({
  title,
  description,
  actionsMenuContent,
}: RosterDashboardHeaderProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{title}</h1>
          {description && (
            <p className="text-sm sm:text-base text-muted-foreground">{description}</p>
          )}
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-100 dark:bg-green-900/30 border border-green-300 dark:border-green-700">
          <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-xs font-medium text-green-700 dark:text-green-300">Auto-refresh</span>
        </div>
      </div>
      <div className="flex gap-2 flex-wrap">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="w-full sm:w-auto">
              <Layers className="mr-2 h-4 w-4" /> Actions
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-72 p-2">
            {actionsMenuContent}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

export interface RosterSummaryMetric {
  label: string;
  value: number;
  valueClassName: string;
}

interface RosterSummaryBarProps {
  currentDay?: string;
  summaryTitle: string;
  metrics: readonly RosterSummaryMetric[];
}

export function RosterSummaryBar({
  currentDay,
  summaryTitle,
  metrics,
}: RosterSummaryBarProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b">
      <div className="flex items-center gap-2">
        <Calendar className="h-5 w-5 text-orange-500 flex-shrink-0" />
        <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
          <span className="text-xs sm:text-sm font-medium text-muted-foreground">Conference Day:</span>
          <span className="text-lg sm:text-xl font-bold text-foreground">
            {currentDay === 'day2' ? 'Day 2' : 'Day 1'}
          </span>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-4">
        <div>
          <div className="text-xs sm:text-sm text-muted-foreground mb-1">{summaryTitle}</div>
          <div className="flex gap-3 sm:gap-4">
            {metrics.map((metric) => (
              <div key={metric.label}>
                <span className="text-xs text-muted-foreground">{metric.label}:</span>
                <span className={`ml-1 text-sm font-bold ${metric.valueClassName}`}>
                  {metric.value}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground border-l pl-4">
          <Filter className="h-4 w-4" />
          <span>Filters</span>
        </div>
      </div>
    </div>
  );
}

interface RosterBulkActionsBarProps<T extends string> {
  selectedCount: number;
  isBulkUpdating: boolean;
  isBulkDeleting: boolean;
  canEdit: boolean;
  canDelete: boolean;
  statusOptions: readonly RosterStatusOption<T>[];
  onBulkStatusUpdate: (status: T) => void;
  onConfirmBulkDelete: () => void;
  triggerClassName?: string;
}

export function RosterBulkActionsBar<T extends string>({
  selectedCount,
  isBulkUpdating,
  isBulkDeleting,
  canEdit,
  canDelete,
  statusOptions,
  onBulkStatusUpdate,
  onConfirmBulkDelete,
  triggerClassName,
}: RosterBulkActionsBarProps<T>) {
  if (selectedCount === 0) return null;

  const isBusy = isBulkUpdating || isBulkDeleting;

  return (
    <div className="border-t pt-3 sm:pt-4 flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
      <span className="text-sm font-semibold text-muted-foreground">{selectedCount} selected</span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            disabled={isBusy || (!canEdit && !canDelete)}
            className={triggerClassName}
          >
            <Layers className="mr-2 h-4 w-4" />
            Bulk Actions
            {isBusy && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuLabel>Set status for selected to:</DropdownMenuLabel>
          {statusOptions.map((opt) => (
            <DropdownMenuItem
              key={opt.status}
              onClick={() => onBulkStatusUpdate(opt.status)}
              disabled={isBulkUpdating || !canEdit}
            >
              <opt.icon className="mr-2 h-4 w-4" />
              {opt.label}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={onConfirmBulkDelete}
            disabled={isBulkDeleting || !canDelete}
            className="text-destructive focus:bg-destructive/10 focus:text-destructive"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete Selected
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
