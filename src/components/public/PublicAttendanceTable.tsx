import type { PublicRollCallEntry } from '@/lib/actions';
import { AttendanceStatusBadge } from '@/components/participants/AttendanceStatusBadge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export function PublicAttendanceTable({ rows, loading }: { rows: PublicRollCallEntry[]; loading: boolean }) {
  if (loading) return <p className="workspace-panel text-sm text-muted-foreground" role="status">Loading Public Sheets…</p>;
  if (!rows.length) return <p className="workspace-panel py-10 text-center text-sm text-muted-foreground">No delegates match these filters.</p>;

  return <div className="overflow-hidden rounded-xl border bg-card">
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Delegate</TableHead>
          <TableHead className="hidden md:table-cell">School</TableHead>
          <TableHead className="hidden md:table-cell">Committee</TableHead>
          <TableHead className="hidden md:table-cell">Country</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(row => <TableRow key={row.id}>
          <TableCell className="font-medium">
            {row.name}
            <span className="mt-1 block text-xs font-normal text-muted-foreground md:hidden">
              {[row.school, row.committee, row.country].filter(Boolean).join(' · ')}
            </span>
          </TableCell>
          <TableCell className="hidden text-muted-foreground md:table-cell">{row.school}</TableCell>
          <TableCell className="hidden text-muted-foreground md:table-cell">{row.committee}</TableCell>
          <TableCell className="hidden text-muted-foreground md:table-cell">{row.country || '—'}</TableCell>
          <TableCell><AttendanceStatusBadge status={row.status} /></TableCell>
        </TableRow>)}
      </TableBody>
    </Table>
  </div>;
}
