'use client';

import { useState, useTransition, useRef } from 'react';
import { readRosterCsv } from '@/lib/roster-csv';
import { useToast } from '@/hooks/use-toast';
import { AlertTriangle, School, Users } from 'lucide-react';
import {
  importParticipants,
  validateParticipantImportData,
  type ParticipantImportValidationResult,
} from '@/lib/actions';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { v4 as uuidv4 } from 'uuid';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { RosterImportDialogShell, type RosterImportStep } from '@/components/roster/RosterImportDialogShell';
import {
  RosterCsvFormatGuide,
  RosterImportCompleteView,
  RosterImportDropzone,
  RosterImportFileSummary,
  RosterImportingView,
} from '@/components/roster/RosterImportSteps';

interface ParsedParticipantCsvRow {
  _rowKey: string;
  id?: string;
  name?: string;
  school?: string;
  committee?: string;
  country?: string;
  classgrade?: string;
  class?: string;
  grade?: string;
  email?: string;
  phone?: string;
  notes?: string;
  additionaldetails?: string;
  [key: string]: string | undefined;
}

interface ImportSummary {
  importedCount: number;
  skippedMissingFields: number;
  skippedExistingId: number;
  skippedMalformedLines: number;
  addedSchools: string[];
  addedCommittees: string[];
}

function buildParticipantImportPayload(parsedData: ParsedParticipantCsvRow[]) {
  return parsedData.flatMap((row) => {
    const name = row.name?.trim();
    const school = row.school?.trim();
    const committee = row.committee?.trim();
    if (!name || !school || !committee) return [];
    return [{
      id: row.id?.trim() || uuidv4(),
      name,
      school,
      committee,
      country: row.country?.trim() || '',
      classGrade: (row.classgrade || row.class || row.grade || '').trim(),
      email: row.email?.trim() || '',
      phone: row.phone?.trim() || '',
      notes: row.notes?.trim() || '',
      additionalDetails: row.additionaldetails?.trim() || '',
    }];
  });
}

function ParticipantCsvFormatGuide() {
  return (
    <RosterCsvFormatGuide
      requiredHeaders={
        <>
          Ensure your CSV file has the headers:{' '}
          <code className="text-xs font-mono p-1 rounded-sm bg-background">name</code>,{' '}
          <code className="text-xs font-mono p-1 rounded-sm bg-background">school</code>, and{' '}
          <code className="text-xs font-mono p-1 rounded-sm bg-background">committee</code>.
        </>
      }
      optionalHeaders={
        <>
          Optional headers include:{' '}
          <code className="text-xs font-mono p-1 rounded-sm bg-background">country</code>,{' '}
          <code className="text-xs font-mono p-1 rounded-sm bg-background">classgrade</code>,{' '}
          <code className="text-xs font-mono p-1 rounded-sm bg-background">email</code>, etc.
        </>
      }
      templateHref="/participants_template.csv"
    />
  );
}

interface ParticipantImportPreviewProps {
  fileName: string | undefined;
  parsedData: ParsedParticipantCsvRow[];
  validationResult: ParticipantImportValidationResult | null;
  addNews: boolean;
  onAddNewsChange: (value: boolean) => void;
}

function ParticipantImportPreview({
  fileName,
  parsedData,
  validationResult,
  addNews,
  onAddNewsChange,
}: ParticipantImportPreviewProps) {
  const hasNewSchools = Boolean(validationResult && validationResult.detectedNewSchools.length > 0);
  const hasNewCommittees = Boolean(
    validationResult && validationResult.detectedNewCommittees.length > 0
  );

  return (
    <div>
      <RosterImportFileSummary fileName={fileName} recordCount={parsedData.length} />
      {(hasNewSchools || hasNewCommittees) && validationResult && (
        <Alert className="mb-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>New System Items Detected!</AlertTitle>
          <AlertDescription>
            <p>Your CSV contains schools or committees that are not in the system yet.</p>
            {hasNewSchools && (
              <p className="mt-2">
                <strong>New Schools:</strong> {validationResult.detectedNewSchools.join(', ')}
              </p>
            )}
            {hasNewCommittees && (
              <p className="mt-1">
                <strong>New Committees:</strong> {validationResult.detectedNewCommittees.join(', ')}
              </p>
            )}
            <div className="flex items-center space-x-2 mt-4">
              <Checkbox
                id="add-new-items"
                checked={addNews}
                onCheckedChange={(c) => onAddNewsChange(Boolean(c.valueOf()))}
              />
              <Label htmlFor="add-new-items" className="text-sm font-medium leading-none">
                Create these new items during import
              </Label>
            </div>
          </AlertDescription>
        </Alert>
      )}
      <h5 className="font-semibold mb-2">Data Preview (First 5 Rows)</h5>
      <div className="border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>School</TableHead>
              <TableHead>Committee</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {parsedData.slice(0, 5).map((row) => (
              <TableRow key={row._rowKey}>
                <TableCell>{row.name}</TableCell>
                <TableCell>{row.school}</TableCell>
                <TableCell>{row.committee}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

export function ImportCsvDialog({ onImportSuccess }: { onImportSuccess?: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<RosterImportStep>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedParticipantCsvRow[]>([]);
  const [validationResult, setValidationResult] = useState<ParticipantImportValidationResult | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [isProcessing, startTransition] = useTransition();
  const [isDragOver, setIsDragOver] = useState(false);
  const [addNews, setAddNews] = useState(true);
  const [importProgress, setImportProgress] = useState(0);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { toast } = useToast();
  const fileRequest = useRef(0);

  const resetState = () => {
    fileRequest.current += 1;
    setStep('upload');
    setFile(null);
    setParsedData([]);
    setValidationResult(null);
    setSummary(null);
    setAddNews(true);
    setImportProgress(0);
    setUploadProgress(0);
  };

  const handleFileSelect = (selectedFile: File | null) => {
    if (isProcessing || !selectedFile) return;
    if (!/\.csv$/i.test(selectedFile.name)) {
      toast({ title: 'Invalid File Type', description: 'Please upload a .csv file.', variant: 'destructive' });
      return;
    }

    const request = ++fileRequest.current;
    setFile(selectedFile);
    setUploadProgress(0);
    startTransition(async () => {
      try {
        const text = await selectedFile.text();
        if (fileRequest.current !== request) return;
        setUploadProgress(100);
        const rawRows = await readRosterCsv(text, ['name', 'school', 'committee']);
        const parsedRows: ParsedParticipantCsvRow[] = rawRows.map((row) => ({ ...row, _rowKey: uuidv4() }));
        const validationData = parsedRows.map((row) => ({
          name: row.name || '',
          school: row.school || '',
          committee: row.committee || '',
        }));
        const validation = await validateParticipantImportData(validationData);
        if (fileRequest.current !== request) return;
        setParsedData(parsedRows);
        setValidationResult(validation);
        setStep('preview');
      } catch (error) {
        if (fileRequest.current !== request) return;
        toast({
          title: 'Validation Failed',
          description: error instanceof Error ? error.message : 'Could not read the CSV.',
          variant: 'destructive',
        });
        resetState();
      }
    });
  };

  const handleImport = () => {
    startTransition(async () => {
      setStep('importing');
      setImportProgress(0);
      try {
        const rows = buildParticipantImportPayload(parsedData);
        const imported = rows.length ? await importParticipants(rows, addNews) : 0;
        setImportProgress(100);
        setSummary({
          importedCount: imported,
          skippedMissingFields: parsedData.length - rows.length,
          skippedExistingId: rows.length - imported,
          skippedMalformedLines: 0,
          addedSchools: addNews ? validationResult?.detectedNewSchools ?? [] : [],
          addedCommittees: addNews ? validationResult?.detectedNewCommittees ?? [] : [],
        });
        setStep('complete');
        onImportSuccess?.();
      } catch (error) {
        toast({
          title: 'Import failed',
          description: error instanceof Error ? error.message : 'Could not import this CSV.',
          variant: 'destructive',
        });
        setStep('preview');
      }
    });
  };

  return (
    <RosterImportDialogShell
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) resetState();
        setIsOpen(open);
      }}
      step={step}
      triggerLabel="Import CSV"
      uploadTitle="Import Participants"
      isProcessing={isProcessing}
      onClose={() => setIsOpen(false)}
      onBack={resetState}
      onConfirmImport={handleImport}
    >
      {step === 'upload' && (
        <div className="space-y-6">
          <RosterImportDropzone
            inputId="csv-upload-participant"
            isDragOver={isDragOver}
            onDragOverChange={setIsDragOver}
            onFileSelect={handleFileSelect}
            isProcessing={isProcessing}
            hasFile={Boolean(file)}
            uploadProgress={uploadProgress}
          />
          <ParticipantCsvFormatGuide />
        </div>
      )}

      {step === 'preview' && (
        <ParticipantImportPreview
          fileName={file?.name}
          parsedData={parsedData}
          validationResult={validationResult}
          addNews={addNews}
          onAddNewsChange={setAddNews}
        />
      )}

      {step === 'importing' && (
        <RosterImportingView title="Importing Participants..." importProgress={importProgress} />
      )}

      {step === 'complete' && summary && (
        <RosterImportCompleteView
          importedCount={summary.importedCount}
          totalCount={parsedData.length}
          entityPluralLabel="participants"
          skippedCount={summary.skippedMissingFields + summary.skippedExistingId}
          addedItemsSummary={
            <>
              {summary.addedSchools.length > 0 && (
                <p>
                  <School className="inline mr-1 h-4 w-4" />
                  {summary.addedSchools.length} new schools added.
                </p>
              )}
              {summary.addedCommittees.length > 0 && (
                <p>
                  <Users className="inline mr-1 h-4 w-4" />
                  {summary.addedCommittees.length} new committees added.
                </p>
              )}
            </>
          }
        />
      )}
    </RosterImportDialogShell>
  );
}
