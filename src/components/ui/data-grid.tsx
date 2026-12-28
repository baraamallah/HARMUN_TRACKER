'use client';

import * as React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface DataGridColumn<TData> {
  id: string;
  header: string;
  cell: (row: TData) => React.ReactNode;
  defaultWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  enableResizing?: boolean;
  sortValue?: (row: TData) => string | number;
  headerClassName?: string;
  cellClassName?: string;
}

interface DataGridProps<TData> {
  data: TData[];
  columns: DataGridColumn<TData>[];
  getRowId: (row: TData) => string;
  emptyMessage?: string;
  loading?: boolean;
  loadingMessage?: string;
  className?: string;
}

type SortState = { columnId: string; direction: 'asc' | 'desc' } | null;

export function DataGrid<TData>({
  data,
  columns,
  getRowId,
  emptyMessage = 'No records found.',
  loading = false,
  loadingMessage = 'Loading…',
  className,
}: DataGridProps<TData>) {
  const initialWidths = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const col of columns) {
      if (col.defaultWidth) map[col.id] = col.defaultWidth;
    }
    return map;
  }, [columns]);

  const [columnWidths, setColumnWidths] = React.useState<Record<string, number>>(initialWidths);
  const [resizingColumnId, setResizingColumnId] = React.useState<string | null>(null);
  const [sort, setSort] = React.useState<SortState>(null);

  const hasCustomWidths = React.useMemo(
    () =>
      columns.some(
        (col) =>
          col.defaultWidth !== undefined &&
          columnWidths[col.id] !== undefined &&
          columnWidths[col.id] !== col.defaultWidth,
      ),
    [columns, columnWidths],
  );

  const sortedData = React.useMemo(() => {
    if (!sort) return data;
    const col = columns.find((c) => c.id === sort.columnId);
    if (!col?.sortValue) return data;
    const getVal = col.sortValue;
    return [...data].sort((a, b) => {
      const av = getVal(a);
      const bv = getVal(b);
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv), undefined, { sensitivity: 'base' });
      return sort.direction === 'asc' ? cmp : -cmp;
    });
  }, [data, columns, sort]);

  function toggleSort(columnId: string) {
    setSort((prev) => {
      if (!prev || prev.columnId !== columnId) return { columnId, direction: 'asc' };
      if (prev.direction === 'asc') return { columnId, direction: 'desc' };
      return null;
    });
  }

  function startResize(
    event: React.PointerEvent<HTMLDivElement>,
    column: DataGridColumn<TData>,
  ) {
    event.preventDefault();
    event.stopPropagation();

    const th = event.currentTarget.parentElement;
    const startX = event.clientX;
    const startWidth =
      columnWidths[column.id] ??
      th?.getBoundingClientRect().width ??
      column.defaultWidth ??
      160;
    const minWidth = column.minWidth ?? 90;
    const maxWidth = column.maxWidth ?? 640;

    setResizingColumnId(column.id);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const onMove = (moveEvent: PointerEvent) => {
      const delta = moveEvent.clientX - startX;
      const nextWidth = Math.max(minWidth, Math.min(maxWidth, Math.round(startWidth + delta)));
      setColumnWidths((prev) => ({ ...prev, [column.id]: nextWidth }));
    };

    const onUp = () => {
      setResizingColumnId(null);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  function resetColumnWidth(column: DataGridColumn<TData>) {
    if (column.defaultWidth === undefined) return;
    setColumnWidths((prev) => ({ ...prev, [column.id]: column.defaultWidth as number }));
  }

  function resetAllWidths() {
    setColumnWidths(initialWidths);
  }

  if (loading) {
    return (
      <p className="workspace-panel text-sm text-muted-foreground" role="status">
        {loadingMessage}
      </p>
    );
  }

  if (!data.length) {
    return (
      <p className="animate-empty-state workspace-panel py-10 text-center text-sm text-muted-foreground">
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className={cn('animate-content-fade overflow-hidden rounded-xl border bg-card shadow-xs', className)}>
      {hasCustomWidths && (
        <div className="flex items-center justify-end border-b bg-muted/30 px-3 py-1.5">
          <Button variant="ghost" size="xs" onClick={resetAllWidths}>
            <RotateCcw aria-hidden="true" />
            <span>Reset column widths</span>
          </Button>
        </div>
      )}
      <div className="w-full overflow-x-auto">
        <table className="w-full table-fixed border-collapse text-sm">
          <thead className="sticky top-0 z-[1] border-b bg-muted/40">
            <tr>
              {columns.map((column) => {
                const canResize = column.enableResizing !== false;
                const isSorted = sort?.columnId === column.id;
                const width = columnWidths[column.id] ?? column.defaultWidth;
                return (
                  <th
                    key={column.id}
                    scope="col"
                    style={width ? { width: `${width}px` } : undefined}
                    className={cn(
                      'group relative h-10 select-none px-3 text-left align-middle text-xs font-medium text-muted-foreground',
                      column.headerClassName,
                    )}
                  >
                    {column.sortValue ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(column.id)}
                        className="inline-flex max-w-full items-center gap-1.5 truncate rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="truncate">{column.header}</span>
                        {isSorted ? (
                          sort.direction === 'asc' ? (
                            <ArrowUp className="size-3.5 shrink-0 text-foreground" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="size-3.5 shrink-0 text-foreground" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown className="size-3 shrink-0 opacity-40 group-hover:opacity-80" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      <span className="block truncate">{column.header}</span>
                    )}

                    {canResize && (
                      <div
                        role="separator"
                        aria-orientation="vertical"
                        aria-label={`Resize ${column.header} column`}
                        title="Drag to resize · Double-click to reset"
                        onPointerDown={(event) => startResize(event, column)}
                        onDoubleClick={() => resetColumnWidth(column)}
                        className={cn(
                          'absolute right-0 top-0 h-full w-2 cursor-col-resize touch-none transition-colors hover:bg-primary/40',
                          resizingColumnId === column.id && 'bg-primary',
                        )}
                      />
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {sortedData.map((row) => (
              <tr
                key={getRowId(row)}
                className="transition-colors hover:bg-muted/35"
              >
                {columns.map((column) => (
                  <td
                    key={column.id}
                    className={cn(
                      'px-3 py-3 align-middle [overflow-wrap:anywhere]',
                      column.cellClassName,
                    )}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
