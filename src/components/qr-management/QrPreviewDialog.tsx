'use client';

import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Participant, StaffMember } from '@/types';
import { buildQrCheckinUrl, generateQRCodeBlob, getQrItemSubtitle } from './qr-generation';

function QrPreviewCard({
  item,
  baseUrl,
  logoUrl,
}: {
  item: Participant | StaffMember;
  baseUrl: string;
  logoUrl?: string;
}) {
  const data = buildQrCheckinUrl(baseUrl, item);
  const [qrSrc, setQrSrc] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let currentUrl: string | null = null;
    let closed = false;

    void generateQRCodeBlob(data, logoUrl, 300, 10, 5).then(blob => {
      if (closed) return;
      currentUrl = URL.createObjectURL(blob);
      setQrSrc(currentUrl);
    }).catch(() => {
      if (!closed) setError(true);
    });

    return () => {
      closed = true;
      if (currentUrl) URL.revokeObjectURL(currentUrl);
    };
  }, [data, logoUrl]);

  return (
    <div className="flex flex-col items-center bg-white p-4 rounded-lg shadow-sm">
      {error ? (
        <p role="alert" className="text-sm text-slate-700">
          Could not generate this QR code.
        </p>
      ) : qrSrc ? (
        <img src={qrSrc} alt="QR Code Preview" className="w-48 h-48" />
      ) : (
        <div className="w-48 h-48 flex items-center justify-center">
          <Loader2 className="animate-spin text-primary" />
        </div>
      )}
      <p className="mt-4 font-bold text-black uppercase">{item.name}</p>
      <p className="text-sm text-gray-500 font-medium">{getQrItemSubtitle(item)}</p>
    </div>
  );
}

export function QrPreviewDialog({
  open,
  item,
  baseUrl,
  logoUrl,
  onOpenChange,
}: {
  open: boolean;
  item: Participant | StaffMember | null;
  baseUrl: string;
  logoUrl?: string;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>QR Code Preview</DialogTitle>
          <DialogDescription>
            Labels are automatically added during the batch download process.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center justify-center p-6 bg-muted/30 rounded-lg border-2 border-dashed">
          {item && baseUrl ? (
            <QrPreviewCard key={JSON.stringify([buildQrCheckinUrl(baseUrl, item), logoUrl])} item={item} baseUrl={baseUrl} logoUrl={logoUrl} />
          ) : null}
        </div>
        <div className="flex justify-center gap-4">
          <Button onClick={() => onOpenChange(false)}>Close Preview</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
