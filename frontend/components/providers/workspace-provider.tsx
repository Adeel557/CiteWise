'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  deleteDocument,
  getDocuments,
  getMarkdown,
  queryDocuments,
  streamQuery,
  USE_STREAMING,
} from '@/lib/api';
import type {
  ChatMessage,
  Citation,
  DocRecord,
  StreamPhase,
  ViewerTab,
} from '@/lib/types';
import { useToast } from '@/components/providers/toast-provider';

interface WorkspaceContextValue {
  docs: DocRecord[];
  docsLoading: boolean;
  docsError: string | null;
  refreshDocs: (silent?: boolean) => Promise<void>;
  removeDoc: (docId: string) => Promise<boolean>;

  uploadOpen: boolean;
  uploadInitialFiles: File[];
  openUpload: (files?: File[]) => void;
  closeUpload: () => void;

  messages: ChatMessage[];
  streaming: boolean;
  phase: StreamPhase;
  ask: (question: string, topK?: number) => Promise<void>;
  stopStreaming: () => void;
  clearChat: () => void;
  retryLast: () => void;
  latestCitations: Citation[];

  tabs: ViewerTab[];
  activeDocId: string | null;
  pendingHighlight: Citation | null;
  mobilePanelOpen: boolean;
  setMobilePanelOpen: (open: boolean) => void;
  openSource: (docId: string, citation?: Citation) => void;
  openDocument: (docId: string, fileName?: string) => void;
  closeTab: (docId: string) => void;
  setActiveDocId: (docId: string | null) => void;
  setPendingHighlight: (citation: Citation | null) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}

let messageCounter = 0;
function nextMessageId(): string {
  messageCounter += 1;
  return `msg-${Date.now()}-${messageCounter}`;
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();

  // ── Documents ──────────────────────────────────────────────────────────
  const [docs, setDocs] = useState<DocRecord[]>([]);
  const [docsLoading, setDocsLoading] = useState(true);
  const [docsError, setDocsError] = useState<string | null>(null);

  const refreshDocs = useCallback(async (silent = false) => {
    if (!silent) setDocsLoading(true);
    try {
      const res = await getDocuments();
      setDocs(res.documents ?? []);
      setDocsError(null);
    } catch (err) {
      setDocsError(err instanceof Error ? err.message : 'Could not load documents');
    } finally {
      if (!silent) setDocsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await getDocuments();
        if (cancelled) return;
        setDocs(res.documents ?? []);
        setDocsError(null);
      } catch (err) {
        if (cancelled) return;
        setDocsError(
          err instanceof Error ? err.message : 'Could not load documents',
        );
      } finally {
        if (!cancelled) setDocsLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const removeDoc = useCallback(
    async (docId: string): Promise<boolean> => {
      try {
        await deleteDocument(docId);
        await refreshDocs(true);
        return true;
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Could not delete document', 'error');
        return false;
      }
    },
    [refreshDocs, toast],
  );

  // ── Upload dialog ──────────────────────────────────────────────────────
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadInitialFiles, setUploadInitialFiles] = useState<File[]>([]);

  const openUpload = useCallback((files: File[] = []) => {
    setUploadInitialFiles(files);
    setUploadOpen(true);
  }, []);

  const closeUpload = useCallback(() => {
    setUploadOpen(false);
    setUploadInitialFiles([]);
  }, []);

  // ── Viewer tabs ────────────────────────────────────────────────────────
  const [tabs, setTabsState] = useState<ViewerTab[]>([]);
  const tabsRef = useRef<ViewerTab[]>([]);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [pendingHighlight, setPendingHighlightState] = useState<Citation | null>(null);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);

  const updateTabs = useCallback(
    (updater: (prev: ViewerTab[]) => ViewerTab[]) => {
      const next = updater(tabsRef.current);
      tabsRef.current = next;
      setTabsState(next);
    },
    [],
  );

  const setPendingHighlight = useCallback((citation: Citation | null) => {
    setPendingHighlightState(citation ? { ...citation } : null);
  }, []);

  const openDocument = useCallback(
    (docId: string, fileName?: string, citation?: Citation | null) => {
      const existing = tabsRef.current.find(tab => tab.docId === docId);
      setActiveDocId(docId);
      setPendingHighlight(citation ?? null);
      setMobilePanelOpen(true);

      if (existing && !existing.loading && !existing.error) return;
      if (existing?.loading) return;

      const fallbackName = fileName ?? citation?.file_name ?? docId;
      if (existing?.error) {
        updateTabs(prev =>
          prev.map(tab =>
            tab.docId === docId
              ? { ...tab, loading: true, error: undefined }
              : tab,
          ),
        );
      } else {
        updateTabs(prev => [
          ...prev,
          {
            docId,
            fileName: fallbackName,
            fileType: '',
            content: '',
            loading: true,
          },
        ]);
      }

      void (async () => {
        try {
          const data = await getMarkdown(docId);
          updateTabs(prev =>
            prev.map(tab =>
              tab.docId === docId
                ? {
                    ...tab,
                    // Keep the human-friendly upload name supplied by the
                    // citation/library; the markdown endpoint falls back to a
                    // hash-based filename when the original extension differs.
                    fileName: tab.fileName || data.file_name || docId,
                    fileType: data.file_type,
                    content: data.content,
                    loading: false,
                    error: undefined,
                  }
                : tab,
            ),
          );
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Could not load document';
          updateTabs(prev =>
            prev.map(tab =>
              tab.docId === docId
                ? { ...tab, loading: false, error: message }
                : tab,
            ),
          );
          toast('Could not load document.', 'error');
        }
      })();
    },
    [setPendingHighlight, toast, updateTabs],
  );

  const openSource = useCallback(
    (docId: string, citation?: Citation) => {
      openDocument(docId, citation?.file_name, citation ?? null);
    },
    [openDocument],
  );

  const closeTab = useCallback(
    (docId: string) => {
      updateTabs(prev => prev.filter(tab => tab.docId !== docId));
      setActiveDocId(prev => {
        if (prev !== docId) return prev;
        const remaining = tabsRef.current;
        return remaining.length ? remaining[remaining.length - 1].docId : null;
      });
      setPendingHighlightState(prev => (prev?.doc_id === docId ? null : prev));
    },
    [updateTabs],
  );

  // ── Chat ───────────────────────────────────────────────────────────────
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [phase, setPhase] = useState<StreamPhase>('idle');
  const abortRef = useRef<AbortController | null>(null);

  const updateAssistant = useCallback(
    (id: string, updater: (message: ChatMessage) => ChatMessage) => {
      setMessages(prev =>
        prev.map(msg => (msg.id === id ? updater(msg) : msg)),
      );
    },
    [],
  );

  const ask = useCallback(
    async (question: string, topK = 5) => {
      const trimmed = question.trim();
      if (!trimmed || streaming) return;

      const userMessage: ChatMessage = {
        id: nextMessageId(),
        role: 'user',
        content: trimmed,
        citations: [],
        createdAt: Date.now(),
        topK,
      };
      const assistantId = nextMessageId();
      const assistantMessage: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        citations: [],
        createdAt: Date.now(),
        topK,
      };

      setMessages(prev => [...prev, userMessage, assistantMessage]);
      setStreaming(true);
      setPhase('searching');

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        if (USE_STREAMING) {
          for await (const event of streamQuery(trimmed, topK, controller.signal)) {
            if (event.type === 'citations') {
              setPhase('generating');
              updateAssistant(assistantId, msg => ({ ...msg, citations: event.data }));
            } else if (event.type === 'token') {
              setPhase('generating');
              updateAssistant(assistantId, msg => ({
                ...msg,
                content: msg.content + event.content,
              }));
            } else if (event.type === 'error') {
              updateAssistant(assistantId, msg => ({ ...msg, error: event.message }));
              toast(event.message, 'error');
            }
          }
        } else {
          const response = await queryDocuments(trimmed, topK, controller.signal);
          updateAssistant(assistantId, msg => ({
            ...msg,
            citations: response.references ?? [],
            content: response.answer ?? '',
          }));
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          updateAssistant(assistantId, msg => ({ ...msg, stopped: true }));
        } else {
          const message = err instanceof Error ? err.message : 'Query failed';
          updateAssistant(assistantId, msg => ({ ...msg, error: message }));
          toast(message, 'error');
        }
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        setStreaming(false);
        setPhase('idle');
      }
    },
    [streaming, toast, updateAssistant],
  );

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const clearChat = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
    setPhase('idle');
  }, []);

  const retryLast = useCallback(() => {
    if (streaming) return;
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'user') {
        void ask(messages[i].content, messages[i].topK ?? 5);
        return;
      }
    }
  }, [ask, messages, streaming]);

  const latestCitations = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'assistant') {
        return messages[i].citations;
      }
    }
    return [];
  }, [messages]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      docs,
      docsLoading,
      docsError,
      refreshDocs,
      removeDoc,
      uploadOpen,
      uploadInitialFiles,
      openUpload,
      closeUpload,
      messages,
      streaming,
      phase,
      ask,
      stopStreaming,
      clearChat,
      retryLast,
      latestCitations,
      tabs,
      activeDocId,
      pendingHighlight,
      mobilePanelOpen,
      setMobilePanelOpen,
      openSource,
      openDocument,
      closeTab,
      setActiveDocId,
      setPendingHighlight,
    }),
    [
      docs,
      docsLoading,
      docsError,
      refreshDocs,
      removeDoc,
      uploadOpen,
      uploadInitialFiles,
      openUpload,
      closeUpload,
      messages,
      streaming,
      phase,
      ask,
      stopStreaming,
      clearChat,
      retryLast,
      latestCitations,
      tabs,
      activeDocId,
      pendingHighlight,
      mobilePanelOpen,
      openSource,
      openDocument,
      closeTab,
      setPendingHighlight,
    ],
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}
