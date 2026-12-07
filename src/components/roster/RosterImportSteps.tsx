'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { CheckCircle, Download, FileText, Info, Loader2, UploadCloud } from 'lucide-react';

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
  return (
    <Label
      htmlFor={inputId}
      className={`relative flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer bg-card hover:bg-accent/50 transition-colors ${isDragOver ? 'border-primary' : 'border-border'}`}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOverChange(true);
      }}
      onDragLeave={() => onDragOverChange(false)}
      onDrop={(e) => {
        e.preventDefault();
        onDragOverChange(false);
        onFileSelect(e.dataTransfer.files[0] ?? null);
      }}
    >
      <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center">
        <UploadCloud className="w-10 h-10 mb-4 text-muted-foreground" />
        <p className="mb-2 text-sm font-semibold text-primary">Click to upload or drag and drop</p>
        <p className="text-xs text-muted-foreground">CSV (up to 5MB)</p>
      </div>
      <Input
        id={inputId}
        type="file"
        accept=".csv"
        className="sr-only"
        onChange={(event) => {
          onFileSelect(event.currentTarget.files?.[0] ?? null);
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
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center">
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
