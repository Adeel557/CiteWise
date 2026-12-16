export interface DocRecord {
  doc_id: string;
  file_name: string;
  file_type: string;
  total_chunks: number;
  total_pages: number;
  upload_timestamp: string;
  status: string;
}

export interface Citation {
  file_name: string;
  page_number: number;
  chunk_index: number;
  chunk_text: string;
  relevance_score: number;
  doc_id: string;
  is_table: boolean;
}

export interface ViewerTab {
  docId: string;
  fileName: string;
  fileType: string;
  content: string;
  loading: boolean;
  error?: string;
}

export interface HealthResponse {
  status: string;
  embedding_provider: string;
  collection: string;
}

export interface DocumentListResponse {
  documents: DocRecord[];
  total: number;
}

export interface FileUploadResult {
  file_name: string;
  doc_id: string;
  file_type: string;
  status: string;
  message: string;
  error?: string | null;
}

export interface UploadResponse {
  total_files: number;
  successful: number;
  failed: number;
  results: FileUploadResult[];
}

export interface DeleteResponse {
  status: string;
  doc_id: string;
  message: string;
}

export interface FileContentResponse {
  doc_id: string;
  file_name: string;
  file_type: string;
  content: string;
  total_pages: number;
}

export type StreamEvent =
  | { type: 'citations'; data: Citation[] }
  | { type: 'token'; content: string }
  | { type: 'done' }
  | { type: 'error'; message: string };

export interface QueryResponse {
  answer: string;
  references: Citation[];
}

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  citations: Citation[];
  createdAt: number;
  topK?: number;
  error?: string;
  stopped?: boolean;
}

export type StreamPhase = 'idle' | 'searching' | 'generating';

export type UploadStatus = 'queued' | 'uploading' | 'ready' | 'error';

export interface UploadQueueItem {
  id: string;
  file: File;
  status: UploadStatus;
  message?: string;
  error?: string;
  docId?: string;
}

export type Theme = 'light' | 'dark';
