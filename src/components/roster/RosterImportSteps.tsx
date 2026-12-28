'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { CheckCircle, Download, FileText, Info, Loader2, UploadCloud } from 'lucide-react';
import { triggerCompletionParticles } from '@/lib/micro-interactions';
import { cn } from '@/lib/utils';

const MAX_CSV_BYTES = 5 * 1024 * 1024;

interface RosterImportDropzoneProps {
  inputId: string;
  isDragOver: boolean;
  onDragOverChange: (over: boolean) => void;
  onFileSelect: (file: File | null) => void;
  isProcessing: boolean;
  hasFile: boolean;
  uploadProgress: number;
}

export function RosterImportDropzone({
  inputId,
  isDragOver,
  onDragOverChange,
  onFileSelect,
  isProcessing,
  hasFile,
  uploadProgress,
}: RosterImportDropzoneProps) {
  const [dragItemCount, setDragItemCount] = React.useState(0);
  const [stackedFiles, setStackedFiles] = React.useState<File[]>([]);
  const [dropError, setDropError] = React.useState<string | null>(null);

  function processFiles(fileList: FileList | null) {
    const files = fileList ? Array.from(fileList) : [];
    if (!files.length) return;

    const validCsvs = files.filter((f) => /\.csv$/i.test(f.name) && f.size <= MAX_CSV_BYTES);
    const oversized = files.find((f) => f.size > MAX_CSV_BYTES);

    if (!validCsvs.length) {
      setDropError(
        oversized
          ? `${oversized.name} exceeds the 5MB limit.`
          : 'Please drop a valid .csv file (up to 5MB).',
      );
      setStackedFiles([]);
      return;
    }

    setDropError(
      validCsvs.length < files.length
        ? `Using ${validCsvs[0].name}. Non-CSV or oversized files were skipped.`
        : null,
    );
    setStackedFiles(validCsvs.slice(0, 4));
    onFileSelect(validCsvs[0]);
  }

  return (
    <div className="space-y-2">
      <Label
        htmlFor={inputId}
        className={cn(
          'relative flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-xl cursor-pointer bg-card transition-all duration-200',
          isDragOver
            ? 'border-primary bg-primary/5 scale-[1.01] shadow-sm'
            : 'border-border hover:bg-accent/50',
        )}
        onDragOver={(e) => {
          e.preventDefault();
          onDragOverChange(true);
          const count = e.dataTransfer.items?.length || e.dataTransfer.files?.length || 1;
          setDragItemCount(count);
        }}
        onDragLeave={() => {
          onDragOverChange(false);
          setDragItemCount(0);
        }}
        onDrop={(e) => {
          e.preventDefault();
          onDragOverChange(false);
          setDragItemCount(0);
          processFiles(e.dataTransfer.files);
        }}
      >
        {/* Multi-file visual stack preview while dragging or after drop */}
        {isDragOver || stackedFiles.length > 1 ? (
          <div className="flex flex-col items-center justify-center text-center animate-content-fade">
            <div className="relative mb-4 h-16 w-20">
              {[2, 1, 0].map((layer) => {
                const visibleCount = Math.max(dragItemCount, stackedFiles.length);
                if (layer > 0 && visibleCount <= layer) return null;
                return (
                  <div
                    key={layer}
                    className="absolute inset-0 flex items-center justify-center rounded-lg border bg-background shadow-sm transition-transform duration-200"
                    style={{
                      transform: `translate(${(layer - 1) * 6}px, ${-layer * 4}px) rotate(${(layer - 1) * 5}deg)`,
                      zIndex: 3 - layer,
                    }}
                  >
                    <FileText className="size-6 text-primary" aria-hidden="true" />
                  </div>
                );
              })}
              <span className="absolute -right-2 -top-2 z-10 flex min-w-6 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-semibold text-primary-foreground shadow">
                {Math.max(dragItemCount, stackedFiles.length)}
              </span>
            </div>
            <p className="text-sm font-semibold text-primary">
              {isDragOver
                ? `Drop ${dragItemCount > 1 ? `${dragItemCount} files` : 'CSV file'} to stack & import`
                : `${stackedFiles.length} CSV files stacked · loading ${stackedFiles[0]?.name}`}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">CSV files up to 5MB</p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center">
            <UploadCloud className="w-10 h-10 mb-4 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5" />
            <p className="mb-2 text-sm font-semibold text-primary">Click to upload or drag and drop</p>
            <p className="text-xs text-muted-foreground">CSV (up to 5MB)</p>
          </div>
        )}
        <Input
          id={inputId}
          type="file"
          accept=".csv"
          multiple
          className="sr-only"
          onChange={(event) => {
            processFiles(event.currentTarget.files);
            event.currentTarget.value = '';
          }}
          disabled={isProcessing}
        />
        {hasFile && isProcessing && (
          <div className="absolute bottom-4 left-4 right-4 px-2">
            <Progress value={uploadProgress} className="w-full h-2" />
            <p className="text-xs text-muted-foreground mt-1 text-center">
              Uploading... {Math.round(uploadProgress)}%
            </p>
          </div>
        )}
      </Label>
      {dropError && (
        <p role="alert" className="text-xs font-medium text-destructive animate-content-fade">
          {dropError}
        </p>
      )}
    </div>
  );
}

interface RosterCsvFormatGuideProps {
  requiredHeaders: React.ReactNode;
  optionalHeaders: React.ReactNode;
  templateHref: string;
}

export function RosterCsvFormatGuide({
  requiredHeaders,
  optionalHeaders,
  templateHref,
}: RosterCsvFormatGuideProps) {
  return (
    <div className="p-4 border rounded-lg bg-secondary/30">
      <div className="flex items-start">
        <Info className="h-5 w-5 mr-3 mt-1 text-muted-foreground flex-shrink-0" />
        <div>
          <h4 className="font-semibold text-base">CSV Format Guide</h4>
          <p className="text-sm text-muted-foreground mt-1">{requiredHeaders}</p>
          <p className="text-sm text-muted-foreground mt-2">{optionalHeaders}</p>
          <Button asChild variant="link" className="p-0 h-auto mt-3 text-sm">
            <a href={templateHref} download>
              <Download className="mr-2 h-4 w-4" />
              Download CSV Template
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}

interface RosterImportFileSummaryProps {
  fileName: string | undefined;
  recordCount: number;
}

export function RosterImportFileSummary({ fileName, recordCount }: RosterImportFileSummaryProps) {
  return (
    <div className="flex items-center gap-4 p-4 bg-secondary/50 rounded-lg mb-4">
      <FileText className="w-10 h-10 text-primary" />
      <div>
        <h4 className="font-semibold">{fileName}</h4>
        <p className="text-sm text-muted-foreground">
          {recordCount} records found. Ready for import.
        </p>
      </div>
    </div>
  );
}

interface RosterImportingViewProps {
  title: string;
  importProgress: number;
}

export function RosterImportingView({ title, importProgress }: RosterImportingViewProps) {
  return (
    <div className="flex flex-col items-center justify-center p-12">
      <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="text-sm text-muted-foreground mt-1">Please wait while we add the records.</p>
      <Progress value={importProgress} className="w-full mt-4" />
      <p className="text-xs text-muted-foreground mt-2">{Math.round(importProgress)}%</p>
    </div>
  );
}

interface RosterImportCompleteViewProps {
  importedCount: number;
  totalCount: number;
  entityPluralLabel: string;
  skippedCount: number;
  addedItemsSummary?: React.ReactNode;
}

export function RosterImportCompleteView({
  importedCount,
  totalCount,
  entityPluralLabel,
  skippedCount,
  addedItemsSummary,
}: RosterImportCompleteViewProps) {
  React.useEffect(() => {
    if (importedCount > 0) {
      triggerCompletionParticles();
    }
  }, [importedCount]);

  return (
    <div className="flex flex-col items-center justify-center p-8 text-center animate-content-fade">
      <CheckCircle className="w-16 h-16 text-green-500 mb-4" />
      <h3 className="text-xl font-semibold">Import Complete</h3>
      <div className="text-sm text-muted-foreground mt-4 space-y-2">
        <p className="text-base">
          Successfully imported <strong className="text-foreground">{importedCount}</strong> of{' '}
          <strong className="text-foreground">{totalCount}</strong> {entityPluralLabel}.
        </p>
        <Separator className="my-2" />
        <div className="flex justify-center gap-4 text-xs">{addedItemsSummary}</div>
        {skippedCount > 0 && (
          <p className="text-amber-600">
            Skipped <strong className="text-amber-700">{skippedCount}</strong> records (missing
            fields or existing ID).
          </p>
        )}
      </div>
    </div>
  );
}
