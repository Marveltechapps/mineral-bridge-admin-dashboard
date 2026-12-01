import { useEffect, useState } from 'react';

/** Private admin file routes need the session cookie and X-Client. An img tag sends neither header. */
export function needsCredentialedFetch(src: string): boolean {
  if (!src || src.startsWith('data:') || src.startsWith('blob:')) return false;
  if (/[?&]sig=/.test(src)) return false;
  return src.includes('/v2/admin/files/') || src.startsWith('/v2/admin/');
}

export async function fetchPrivateAdminFile(url: string): Promise<Blob> {
  const response = await fetch(url, {
    credentials: 'include',
    headers: { 'X-Client': 'admin', Accept: '*/*' },
  });
  if (!response.ok) throw new Error('unavailable');
  return response.blob();
}

/** Opens a private file in a new tab using the admin session. Signed and public URLs open directly. */
export async function openPrivateAdminFile(url: string): Promise<void> {
  if (!needsCredentialedFetch(url)) {
    window.open(url, '_blank', 'noopener');
    return;
  }
  const blob = await fetchPrivateAdminFile(url);
  const objectUrl = URL.createObjectURL(blob);
  window.open(objectUrl, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}

/** Resolves a drawer image to a URL the browser can paint. Private files become blob URLs. */
export function useSecureObjectUrl(src: string): { url: string; failed: boolean } {
  const [url, setUrl] = useState(() => (src && !needsCredentialedFetch(src) ? src : ''));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!src) {
      setUrl('');
      setFailed(false);
      return;
    }
    if (!needsCredentialedFetch(src)) {
      setUrl(src);
      setFailed(false);
      return;
    }
    let cancelled = false;
    let objectUrl = '';
    setUrl('');
    setFailed(false);
    void fetchPrivateAdminFile(src)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  return { url, failed };
}
