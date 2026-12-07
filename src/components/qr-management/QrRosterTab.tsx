'use client';

import type * as React from 'react';
import {
  Loader2,
  QrCode as QrCodeIcon,
  Search,
  Users,
  FileArchive,
  Filter,
  Eye,
  Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export interface QrFilterConfig {
  label: string;
  selected: string;
  options: string[];
  onSelect: (value: string) => void;
}

export interface QrRosterItem {
  id: string;
  name: string;
  subtitle: string;
}

function QrFilterDropdown({
  filter,
  disabled,
}: {
  filter: QrFilterConfig;
  disabled: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={disabled}>
          <Filter className="mr-2 h-4 w-4" /> {filter.selected}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuLabel>{filter.label}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {filter.options.map((option) => (
          <DropdownMenuItem key={option} onClick={() => filter.onSelect(option)}>
            {option}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function QrRosterGrid({
  items,
  isLoading,
  hasBaseUrl,
  loadingLabel,
  emptyLabel,
  onPreview,
}: {
  items: QrRosterItem[];
  isLoading: boolean;
  hasBaseUrl: boolean;
  loadingLabel: string;
  emptyLabel: string;
  onPreview: (id: string) => void;
}) {
  if (isLoading) {
    return (
      <div className="text-center py-10 text-muted-foreground">
        <Loader2 className="h-12 w-12 mx-auto mb-3 opacity-50 animate-spin" />
        {loadingLabel}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-10 text-muted-foreground">
        <Users className="h-16 w-16 mx-auto mb-3 opacity-50" />
        {emptyLabel}
      </div>
    );
  }

  if (!hasBaseUrl) {
    return (
      <p className="text-center text-orange-500 py-10">
        Initializing application base URL to generate QR links...
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 max-h-[600px] overflow-y-auto p-2 border rounded-lg bg-muted/20">
      {items.map((item) => (
        <Card key={item.id} className="group overflow-hidden">
          <div className="p-4 flex flex-col items-center text-center">
            <div className="w-24 h-24 bg-white p-2 rounded border group-hover:border-primary/40 transition-colors">
              <QrCodeIcon className="w-full h-full text-muted-foreground/30" />
            </div>
            <p className="mt-3 font-semibold w-full [overflow-wrap:anywhere]">{item.name}</p>
            <p className="text-xs text-muted-foreground w-full [overflow-wrap:anywhere]">
              {item.subtitle}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              aria-label={`Preview QR for ${item.name}`}
              onClick={() => onPreview(item.id)}
            >
              <Eye className="h-3 w-3 mr-1" /> Preview
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

export function QrRosterTab({
  title,
  description,
  searchPlaceholder,
  searchTerm,
  onSearchChange,
  primaryFilter,
  secondaryFilter,
  infoMessage,
  items,
  isLoading,
  isZipping,
  isAnyZipping,
  hasBaseUrl,
  loadingLabel,
  emptyLabel,
  onDownloadZip,
  onPreview,
}: {
  title: string;
  description: string;
  searchPlaceholder: string;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  primaryFilter: QrFilterConfig;
  secondaryFilter: QrFilterConfig;
  infoMessage: React.ReactNode;
  items: QrRosterItem[];
  isLoading: boolean;
  isZipping: boolean;
  isAnyZipping: boolean;
  hasBaseUrl: boolean;
  loadingLabel: string;
  emptyLabel: string;
  onDownloadZip: () => void;
  onPreview: (id: string) => void;
}) {
  const controlsDisabled = isLoading || isZipping;
  const downloadDisabled = isLoading || isAnyZipping || items.length === 0 || !hasBaseUrl;

  return (
    <Card className="shadow-xl hover:shadow-2xl transition-shadow duration-300 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold flex items-center gap-2">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-grow">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder={searchPlaceholder}
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10 w-full focus-visible:ring-primary"
              disabled={controlsDisabled}
            />
          </div>

          <QrFilterDropdown filter={primaryFilter} disabled={controlsDisabled} />
          <QrFilterDropdown filter={secondaryFilter} disabled={controlsDisabled} />

          <Button
            onClick={onDownloadZip}
            disabled={downloadDisabled}
            className="w-full sm:w-auto font-semibold"
          >
            {isZipping ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            ) : (
              <FileArchive className="mr-2 h-5 w-5" />
            )}
            Generate & Download {items.length} QRs
          </Button>
        </div>

        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 p-4 rounded-lg flex items-start gap-3 mb-6">
          <Info className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
          <p className="text-sm text-blue-700 dark:text-blue-300">{infoMessage}</p>
        </div>

        <QrRosterGrid
          items={items}
          isLoading={isLoading}
          hasBaseUrl={hasBaseUrl}
          loadingLabel={loadingLabel}
          emptyLabel={emptyLabel}
          onPreview={onPreview}
        />
      </CardContent>
    </Card>
  );
}
