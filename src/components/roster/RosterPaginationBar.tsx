'use client';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';

const PAGE_SIZE_OPTIONS = [5, 10, 25, 50, 100];

interface RosterPaginationBarProps {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export function RosterPaginationBar({
  currentPage,
  totalPages,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}: RosterPaginationBarProps) {
  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className="flex flex-col md:flex-row md:flex-wrap items-center justify-between gap-4 px-2 py-4 border-t bg-muted/20 rounded-xl">
      <div className="flex items-center gap-2 order-2 sm:order-1">
        <span className="text-xs sm:text-sm text-muted-foreground font-medium">
          Showing <span className="text-foreground font-bold">{startItem}</span> to{' '}
          <span className="text-foreground font-bold">{endItem}</span> of{' '}
          <span className="text-foreground font-bold">{totalItems}</span>
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 order-1 sm:order-2 w-full sm:w-auto">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider hidden xs:inline">
            Lines:
          </span>
          <Select value={pageSize.toString()} onValueChange={(val) => onPageSizeChange(Number(val))}>
            <SelectTrigger className="w-[70px] min-h-8 text-xs font-bold border-2">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZE_OPTIONS.map((v) => (
                <SelectItem key={v} value={v.toString()}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-1 bg-background border-2 rounded-xl p-0.5 shadow-sm">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-lg"
            onClick={() => onPageChange(1)}
            disabled={currentPage === 1}
            title="First Page"
          >
            <ChevronsLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-lg"
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            title="Previous Page"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="px-3 flex items-center gap-1 font-mono text-xs font-black bg-muted/50 h-8 rounded-md border shadow-inner">
            <span className="text-primary">{currentPage}</span>
            <span className="text-muted-foreground">/</span>
            <span>{totalPages}</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-lg"
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            title="Next Page"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-lg"
            onClick={() => onPageChange(totalPages)}
            disabled={currentPage === totalPages}
            title="Last Page"
          >
            <ChevronsRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
