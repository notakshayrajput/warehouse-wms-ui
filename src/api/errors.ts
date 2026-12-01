import axios from 'axios';

/**
 * Turn any thrown value (usually an AxiosError carrying a DRF error body) into one readable line.
 * Handles `{"detail": "..."}`, field errors `{"field": ["msg"]}` and network failures.
 */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return 'Cannot reach the server. Check your connection and try again.';
    return messageFromBody(error.response.data) ?? `Request failed (${error.response.status}).`;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function getErrorStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}

function messageFromBody(data: unknown): string | null {
  if (typeof data === 'string') return data.length > 0 && data.length < 300 ? data : null;
  if (Array.isArray(data)) return data.map(String).join(' ');
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>;
    if (typeof record.detail === 'string') return record.detail;
    const parts = Object.entries(record).map(([field, value]) => {
      const text = Array.isArray(value) ? value.map(String).join(' ') : String(value);
      return field === 'non_field_errors' ? text : `${humanize(field)}: ${text}`;
    });
    return parts.length ? parts.join(' ') : null;
  }
  return null;
}

function humanize(field: string): string {
  const spaced = field.replace(/_/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
