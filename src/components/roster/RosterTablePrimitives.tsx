'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ArrowUpDown } from 'lucide-react';

const SKELETON_ROWS = ['row-1', 'row-2', 'row-3', 'row-4', 'row-5'] as const;

export interface RosterSkeletonColumn {
  key: string;
  headClassName?: string;
  cellClassName?: string;
  headSkeletonClass: string;
  cellSkeletonClass: string;
}

interface RosterCellProps {
  visible?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function RosterCell({ visible, className, children }: RosterCellProps) {
  if (!visible) return null;
  return <TableCell className={className}>{children}</TableCell>;
}

interface RosterHeadCellProps {
  visible?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function RosterHeadCell({ visible, className, children }: RosterHeadCellProps) {
  if (!visible) return null;
  return <TableHead className={className}>{children}</TableHead>;
}

interface SortableColumnHeaderProps {
  visible?: boolean;
  label: string;
  isActive: boolean;
  sortOrder: 'asc' | 'desc';
  onSort: () => void;
  className?: string;
  tooltip?: string;
}

export function SortableColumnHeader({
  visible,
  label,
  isActive,
  sortOrder,
  onSort,
  className,
  tooltip,
}: SortableColumnHeaderProps) {
  if (!visible) return null;

  const iconClassName = !isActive
    ? 'ml-2 h-4 w-4 opacity-30 group-hover:opacity-70'
    : sortOrder === 'asc'
      ? 'ml-2 h-4 w-4 opacity-100 text-primary'
      : 'ml-2 h-4 w-4 opacity-100 text-primary transform rotate-180';

  const button = (
    <Button variant="ghost" onClick={onSort} className="px-1 group">
      {label} <ArrowUpDown className={iconClassName} />
    </Button>
  );

  return (
    <TableHead className={className}>
      {tooltip ? (
        <Tooltip>
          <TooltipTrigger asChild>{button}</TooltipTrigger>
          <TooltipContent>{tooltip}</TooltipContent>
        </Tooltip>
      ) : (
        button
      )}
    </TableHead>
  );
}

interface RosterTableSkeletonProps {
  columns: readonly RosterSkeletonColumn[];
  rowKeyPrefix: string;
}

export function RosterTableSkeleton({ columns, rowKeyPrefix }: RosterTableSkeletonProps) {
  return (
    <div className="rounded-lg border shadow-sm overflow-x-auto">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            {columns.map((col) => (
              <TableHead key={col.key} className={col.headClassName}>
                <Skeleton className={col.headSkeletonClass} />
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {SKELETON_ROWS.map((rowId) => (
            <TableRow key={`${rowKeyPrefix}-${rowId}`} className="bg-background">
              {columns.map((col) => (
                <TableCell key={col.key} className={col.cellClassName}>
                  <Skeleton className={col.cellSkeletonClass} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

interface RosterEmptyStateProps {
  icon: React.ElementType;
  iconHint: string;
  title: string;
  description: string;
}

export function RosterEmptyState({
  icon: Icon,
  iconHint,
  title,
  description,
}: RosterEmptyStateProps) {
  return (
    <div className="animate-empty-state flex flex-col items-center justify-center min-h-[400px] border rounded-lg shadow-sm bg-card p-10 text-center">
      <Icon className="h-24 w-24 text-muted-foreground/50 mb-6" data-ai-hint={iconHint} />
      <h3 className="text-2xl font-semibold text-foreground mb-2">{title}</h3>
      <p className="text-lg text-muted-foreground">{description}</p>
    </div>
  );
}
