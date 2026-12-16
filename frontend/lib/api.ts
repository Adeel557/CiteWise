import type {
  DeleteResponse,
  DocumentListResponse,
  FileContentResponse,
  HealthResponse,
  QueryResponse,
  StreamEvent,
  UploadResponse,
} from '@/lib/types';

export const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8001'
).replace(/\/$/, '');

// Keep SSE streaming for local development; remote deployments (e.g. via a
// Cloudflare Quick Tunnel) use the non-streaming /query endpoint instead.
export const USE_STREAMING = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(
  API_BASE,
);

async function errorMessage(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.detail === 'string') return data.detail;
    if (Array.isArray(data?.detail) && data.detail[0]?.msg) return data.detail[0].msg;
    if (typeof data?.message === 'string') return data.message;
  } catch {
    /* response was not JSON */
  }
  return `Request failed (${res.status})`;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, init);
  if (!res.ok) throw new Error(await errorMessage(res));
  return (await res.json()) as T;
}

export function getHealth(): Promise<HealthResponse> {
  return request<HealthResponse>('/health');
}

export function getDocuments(): Promise<DocumentListResponse> {
  return request<DocumentListResponse>('/documents');
}

export function deleteDocument(docId: string): Promise<DeleteResponse> {
  return request<DeleteResponse>(`/documents/${encodeURIComponent(docId)}`, {
    method: 'DELETE',
  });
}

export function uploadDocuments(files: File[]): Promise<UploadResponse> {
  const form = new FormData();
  files.forEach(file => form.append('files', file));
  return request<UploadResponse>('/upload', { method: 'POST', body: form });
}

export function getMarkdown(docId: string): Promise<FileContentResponse> {
  return request<FileContentResponse>(
    `/files/${encodeURIComponent(docId)}/markdown`,
  );
}

export function originalFileUrl(docId: string): string {
  return `${API_BASE}/files/${encodeURIComponent(docId)}/original`;
}

/**
 * Non-streaming RAG query. Returns the complete answer and citations in one
 * JSON response (used when SSE is unavailable through a tunnel/proxy).
 */
export function queryDocuments(
  question: string,
  topK: number,
  signal?: AbortSignal,
): Promise<QueryResponse> {
  return request<QueryResponse>('/query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, top_k: topK }),
    signal,
  });
}

/**
 * Streams a RAG query from the backend SSE endpoint. Yields typed events for
 * citations, answer tokens, completion, and server-reported errors.
 */
export async function* streamQuery(
  question: string,
  topK: number,
  signal?: AbortSignal,
): AsyncGenerator<StreamEvent> {
  const res = await fetch(`${API_BASE}/query/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, top_k: topK }),
    signal,
  });

  if (!res.ok) throw new Error(await errorMessage(res));
  if (!res.body) throw new Error('Streaming is not supported by this browser.');

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const parseLine = (line: string): StreamEvent | null => {
    if (!line.startsWith('data: ')) return null;
    try {
      return JSON.parse(line.slice(6)) as StreamEvent;
    } catch {
      return null;
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      const ev = parseLine(line.trim());
      if (ev) yield ev;
    }
  }

  buffer += decoder.decode();
  for (const line of buffer.split('\n')) {
    const ev = parseLine(line.trim());
    if (ev) yield ev;
  }
}
