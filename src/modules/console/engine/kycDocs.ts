/** How a KYC capture is drawn in the admin console. A missing file is a label, never a broken image. */

export interface KycDocView {
  kind?: string;
  name?: string;
  url?: string;
  fileId?: string;
  availability?: string;
  mimeType?: string;
}

/** Prefer an explicit URL; otherwise stream via the admin content route when a fileId is known. */
export function kycDocSrc(doc: KycDocView | null | undefined): string {
  if (!doc) return '';
  if (typeof doc.url === 'string' && doc.url) return doc.url;
  if (doc.fileId) return '/v2/admin/files/' + encodeURIComponent(doc.fileId) + '/content';
  return '';
}

export function kycDocPreview(doc: KycDocView | null | undefined): { img: string; ph: string; open?: string } {
  if (!doc) return { img: '', ph: 'unavailable' };
  // Availability from a HEAD miss is ignored only when a fileId is known (same rule as sell photos).
  // A console URL with availability=unavailable and no fileId still means "missing".
  if (doc.availability === 'unavailable' && !doc.fileId) return { img: '', ph: 'unavailable' };
  const url = kycDocSrc(doc);
  if (!url && doc.availability === 'unavailable') return { img: '', ph: 'unavailable' };
  const kind = doc.kind || '';
  const mime = doc.mimeType || '';
  const namedPdf = /\.pdf$/i.test(doc.name || '') || /application\/pdf/i.test(mime);
  const demoPdf = !url && (kind === 'address' || kind === 'business' || kind === 'proof_of_address' || kind === 'business_registration');
  const pdf = namedPdf || demoPdf;
  if (url && pdf) return { img: '', ph: 'PDF', open: url };
  if (url) return { img: url, ph: '', open: url };
  return { img: '', ph: pdf ? 'PDF' : 'SCAN' };
}
