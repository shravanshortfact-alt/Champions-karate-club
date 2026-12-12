/**
 * Opens an image URL (including base64 data: URIs) safely in a new browser tab.
 * Modern browsers block direct navigation to data: URLs via <a href="data:...">,
 * so we convert data: URIs to a temporary Blob URL first.
 */
export function openImageInNewTab(url: string) {
  if (!url) return;

  if (url.startsWith('data:')) {
    try {
      const [header, base64] = url.split(',');
      const mimeMatch = header.match(/data:([^;]+)/);
      const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: mime });
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
      return;
    } catch (e) {
      console.error('Failed to open data URL:', e);
    }
  }

  window.open(url, '_blank', 'noopener,noreferrer');
}

