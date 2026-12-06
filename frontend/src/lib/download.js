import { api } from './api.js';

/**
 * Fetches a protected binary/text resource (PDF report, CSV export) using the
 * authenticated Axios client and triggers a browser file download.
 */
export async function downloadAuthenticatedFile(url, fallbackFilename, params = {}) {
  const response = await api.get(url, {
    params,
    responseType: 'blob',
  });

  const disposition = response.headers?.['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackFilename;

  const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}
