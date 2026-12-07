'use client';

import { useState, useTransition, useRef } from 'react';
import { readRosterCsv } from '@/lib/roster-csv';
import { useToast } from '@/hooks/use-toast';
import { AlertTriangle, Briefcase } from 'lucide-react';
import {
  importStaff,
  validateStaffImportData,
  type StaffImportValidationResult,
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

interface ParsedStaffCsvRow {
  _rowKey: string;
  id?: string;
  name?: string;
  role?: string;
  department?: string;
  team?: string;
  email?: string;
  phone?: string;
  contactinfo?: string;
  notes?: string;
  [key: string]: string | undefined;
}

interface ImportSummary {
  importedCount: number;
  skippedMissingFields: number;
  skippedExistingId: number;
  skippedMalformedLines: number;
  addedTeams: string[];
}

function buildStaffImportPayload(parsedData: ParsedStaffCsvRow[]) {
  return parsedData.flatMap((row) => {
    const name = row.name?.trim();
    const role = row.role?.trim();
    if (!name || !role) return [];
    return [{
      id: row.id?.trim() || uuidv4(),
      name,
      role,
      department: row.department?.trim() || '',
      team: row.team?.trim() || '',
      email: row.email?.trim() || '',
      phone: row.phone?.trim() || '',
      contactInfo: row.contactinfo?.trim() || '',
      notes: row.notes?.trim() || '',
    }];
  });
}

function StaffCsvFormatGuide() {
  return (
    <RosterCsvFormatGuide
      requiredHeaders={
        <>
          Ensure your CSV file has the headers:{' '}
          <code className="text-xs font-mono p-1 rounded-sm bg-background">name</code> and{' '}
          <code className="text-xs font-mono p-1 rounded-sm bg-background">role</code>.
        </>
      }
      optionalHeaders={
        <>
          Optional headers include:{' '}
          <code className="text-xs font-mono p-1 rounded-sm bg-background">department</code>,{' '}
          <code className="text-xs font-mono p-1 rounded-sm bg-background">team</code>,{' '}
          <code className="text-xs font-mono p-1 rounded-sm bg-background">email</code>, etc.
        </>
      }
      templateHref="/staff_template.csv"
    />
  );
}

interface StaffImportPreviewProps {
  fileName: string | undefined;
  parsedData: ParsedStaffCsvRow[];
  validationResult: StaffImportValidationResult | null;
  addNews: boolean;
  onAddNewsChange: (value: boolean) => void;
}

function StaffImportPreview({
  fileName,
  parsedData,
  validationResult,
  addNews,
  onAddNewsChange,
}: StaffImportPreviewProps) {
  return (
    <div>
      <RosterImportFileSummary fileName={fileName} recordCount={parsedData.length} />
      {validationResult && validationResult.detectedNewTeams.length > 0 && (
        <Alert className="mb-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>New Staff Teams Detected!</AlertTitle>
          <AlertDescription>
            <p>Your CSV contains teams that are not in the system yet.</p>
            <p className="mt-2">
              <strong>New Teams:</strong> {validationResult.detectedNewTeams.join(', ')}
            </p>
            <div className="flex items-center space-x-2 mt-4">
              <Checkbox
                id="add-new-items-staff"
                checked={addNews}
                onCheckedChange={(c) => onAddNewsChange(Boolean(c.valueOf()))}
              />
              <Label htmlFor="add-new-items-staff" className="text-sm font-medium leading-none">
                Create these new teams during import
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
              <TableHead>Role</TableHead>
              <TableHead>Team</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {parsedData.slice(0, 5).map((row) => (
              <TableRow key={row._rowKey}>
                <TableCell>{row.name}</TableCell>
                <TableCell>{row.role}</TableCell>
                <TableCell>{row.team}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

export function ImportStaffCsvDialog({ onImportSuccess }: { onImportSuccess?: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<RosterImportStep>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedStaffCsvRow[]>([]);
  const [validationResult, setValidationResult] = useState<StaffImportValidationResult | null>(null);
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
        const rawRows = await readRosterCsv(text, ['name', 'role']);
        const parsedRows: ParsedStaffCsvRow[] = rawRows.map((row) => ({ ...row, _rowKey: uuidv4() }));
        const validationData = parsedRows.map((row) => ({
          name: row.name || '',
          role: row.role || '',
          team: row.team || '',
        }));
        const validation = await validateStaffImportData(validationData);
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
        const rows = buildStaffImportPayload(parsedData);
        const imported = rows.length ? await importStaff(rows, addNews) : 0;
        setImportProgress(100);
        setSummary({
          importedCount: imported,
          skippedMissingFields: parsedData.length - rows.length,
          skippedExistingId: rows.length - imported,
          skippedMalformedLines: 0,
          addedTeams: addNews ? validationResult?.detectedNewTeams ?? [] : [],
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
      triggerLabel="Import Staff CSV"
      uploadTitle="Import Staff Members"
      isProcessing={isProcessing}
      onClose={() => setIsOpen(false)}
      onBack={resetState}
      onConfirmImport={handleImport}
    >
      {step === 'upload' && (
        <div className="space-y-6">
          <RosterImportDropzone
            inputId="csv-upload-staff"
            isDragOver={isDragOver}
            onDragOverChange={setIsDragOver}
            onFileSelect={handleFileSelect}
            isProcessing={isProcessing}
            hasFile={Boolean(file)}
            uploadProgress={uploadProgress}
          />
          <StaffCsvFormatGuide />
        </div>
      )}

      {step === 'preview' && (
        <StaffImportPreview
          fileName={file?.name}
          parsedData={parsedData}
          validationResult={validationResult}
          addNews={addNews}
          onAddNewsChange={setAddNews}
        />
      )}

      {step === 'importing' && (
        <RosterImportingView title="Importing Staff..." importProgress={importProgress} />
      )}

      {step === 'complete' && summary && (
        <RosterImportCompleteView
          importedCount={summary.importedCount}
          totalCount={parsedData.length}
          entityPluralLabel="staff members"
          skippedCount={summary.skippedMissingFields + summary.skippedExistingId}
          addedItemsSummary={
            summary.addedTeams.length > 0 ? (
              <p>
                <Briefcase className="inline mr-1 h-4 w-4" />
                {summary.addedTeams.length} new teams added.
              </p>
            ) : null
          }
        />
      )}
    </RosterImportDialogShell>
  );
}
