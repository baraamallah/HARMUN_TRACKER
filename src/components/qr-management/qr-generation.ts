import QRCodeStyling, { type Options as QRCodeStylingOptions } from 'qr-code-styling';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import type { Participant, StaffMember } from '@/types';

const QR_BATCH_CONCURRENCY = 4;

export type QrEntityType = 'participant' | 'staff';

export function buildQrCheckinUrl(baseUrl: string, item: Participant | StaffMember): string {
  const route = 'school' in item ? 'checkin' : 'staff-checkin';
  return `${baseUrl}/${route}?id=${encodeURIComponent(item.id)}`;
}

export function getQrItemSubtitle(item: Participant | StaffMember): string {
  return 'school' in item ? item.school : item.team || item.role;
}

export async function generateQRCodeBlob(
  data: string,
  logoUrl?: string,
  size = 600,
  margin = 20,
  imageMargin = 10,
): Promise<Blob> {
  const qrOptions: QRCodeStylingOptions = {
    data,
    width: size,
    height: size,
    margin,
    qrOptions: { typeNumber: 0, mode: 'Byte', errorCorrectionLevel: 'H' },
    imageOptions: {
      hideBackgroundDots: true,
      imageSize: 0.3,
      margin: imageMargin,
      crossOrigin: 'anonymous',
    },
    dotsOptions: { type: 'rounded', color: '#1a1a1a' },
    backgroundOptions: { color: '#ffffff' },
    cornersSquareOptions: { type: 'extra-rounded', color: '#000000' },
    cornersDotOptions: { type: 'dot', color: '#000000' },
    image: logoUrl,
  };
  const qrInstance = new QRCodeStyling(qrOptions);
  const raw = await qrInstance.getRawData('png');
  if (!raw) throw new Error('Could not generate QR code image.');
  return raw as Blob;
}

export async function combineQRWithText(
  item: Participant | StaffMember,
  qrBlob: Blob,
): Promise<Blob> {
  const img = await createImageBitmap(qrBlob);
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Failed to get canvas context');

    const textHeight = 120;
    canvas.width = img.width;
    canvas.height = img.height + textHeight;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    ctx.fillStyle = '#000000';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.name.toUpperCase(), canvas.width / 2, img.height + 50);

    ctx.font = '32px sans-serif';
    ctx.fillStyle = '#666666';
    const subtitle = getQrItemSubtitle(item);
    if (subtitle) {
      ctx.fillText(subtitle, canvas.width / 2, img.height + 95);
    }

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not create a PNG from the QR image.'));
      }, 'image/png');
    });
  } finally {
    img.close();
  }
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  let failed = false;

  async function runNext(): Promise<void> {
    if (failed || nextIndex >= items.length) return;

    const currentIndex = nextIndex++;
    try {
      results[currentIndex] = await worker(items[currentIndex], currentIndex);
    } catch (error) {
      failed = true;
      throw error;
    }
    return runNext();
  }

  const workerCount = Math.min(Math.max(1, limit), items.length);
  const workers = await Promise.allSettled(Array.from({ length: workerCount }, () => runNext()));
  const rejection = workers.find(worker => worker.status === 'rejected');
  if (rejection?.status === 'rejected') throw rejection.reason;
  return results;
}

export async function exportLabeledQrZip({
  items,
  type,
  appBaseUrl,
  eventLogoUrl,
  onStatus,
  onProgress,
}: {
  items: Array<Participant | StaffMember>;
  type: QrEntityType;
  appBaseUrl: string;
  eventLogoUrl?: string;
  onStatus: (status: string) => void;
  onProgress: (percent: number) => void;
}): Promise<void> {
  let completed = 0;

  const files = await runWithConcurrency(items, QR_BATCH_CONCURRENCY, async (item, index) => {
    onStatus(`Generating QR for ${item.name}...`);
    const qrData = buildQrCheckinUrl(appBaseUrl, item);
    const qrBlob = await generateQRCodeBlob(qrData, eventLogoUrl);
    const combinedBlob = await combineQRWithText(item, qrBlob);
    const safeName = item.name.trim().replace(/[^\p{L}\p{N}_-]+/gu, '_') || type;

    completed += 1;
    onProgress((completed / items.length) * 50);

    return {
      filename: `${type}_${index + 1}_${safeName}.png`,
      blob: combinedBlob,
    };
  });

  const zip = new JSZip();
  files.forEach(({ filename, blob }) => {
    zip.file(filename, blob);
  });

  onStatus('Compressing ZIP file...');
  const zipBlob = await zip.generateAsync({ type: 'blob' }, (metadata) => {
    onProgress(50 + metadata.percent / 2);
  });

  saveAs(zipBlob, `HARMUN_${type}_Labeled_QRs.zip`);
}
