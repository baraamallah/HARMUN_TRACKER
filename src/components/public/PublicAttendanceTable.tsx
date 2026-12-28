'use client';

import * as React from 'react';
import type { PublicRollCallEntry } from '@/lib/actions';
import { AttendanceStatusBadge } from '@/components/participants/AttendanceStatusBadge';
import { DataGrid, type DataGridColumn } from '@/components/ui/data-grid';

export function PublicAttendanceTable({
  rows,
  loading,
}: {
  rows: PublicRollCallEntry[];
  loading: boolean;
}) {
  const columns = React.useMemo<DataGridColumn<PublicRollCallEntry>[]>(
    () => [
      {
        id: 'name',
        header: 'Delegate',
        defaultWidth: 240,
        minWidth: 160,
        maxWidth: 460,
        sortValue: (row) => row.name,
        cellClassName: 'font-medium',
        cell: (row) => (
          <>
            <span>{row.name}</span>
            <span className="mt-1 block text-xs font-normal text-muted-foreground md:hidden">
              {[row.school, row.committee, row.country].filter(Boolean).join(' · ')}
            </span>
          </>
        ),
      },
      {
        id: 'school',
        header: 'School',
        defaultWidth: 200,
        minWidth: 120,
        maxWidth: 420,
        sortValue: (row) => row.school || '',
        headerClassName: 'hidden md:table-cell',
        cellClassName: 'hidden text-muted-foreground md:table-cell',
        cell: (row) => row.school || '—',
      },
      {
        id: 'committee',
        header: 'Committee',
        defaultWidth: 180,
        minWidth: 120,
        maxWidth: 380,
        sortValue: (row) => row.committee || '',
        headerClassName: 'hidden md:table-cell',
        cellClassName: 'hidden text-muted-foreground md:table-cell',
        cell: (row) => row.committee || '—',
      },
      {
        id: 'country',
        header: 'Country',
        defaultWidth: 160,
        minWidth: 110,
        maxWidth: 320,
        sortValue: (row) => row.country || '',
        headerClassName: 'hidden md:table-cell',
        cellClassName: 'hidden text-muted-foreground md:table-cell',
        cell: (row) => row.country || '—',
      },
      {
        id: 'status',
        header: 'Status',
        defaultWidth: 140,
        enableResizing: false,
        sortValue: (row) => row.status,
        cell: (row) => <AttendanceStatusBadge status={row.status} />,
      },
    ],
    [],
  );

  return (
    <DataGrid
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
      loading={loading}
      loadingMessage="Loading Public Sheets…"
      emptyMessage="No delegates match these filters."
    />
  );
}
