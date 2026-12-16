# CiteWise — AI Document Analyst

CiteWise is a Retrieval-Augmented Generation (RAG) workspace that turns your documents into grounded answers with exact, verifiable citations. Upload PDFs, Word documents, Markdown, CSV, or text files, ask questions in plain language, and open any cited passage directly in an in-app document viewer.

## Features

- **Document library**: Upload and manage PDF, DOCX, MD, MARKDOWN, CSV, and TXT files (up to 50 MB each by default) with search, type filters, sorting, and grid/list views.
- **Grounded Q&A**: Streaming answers backed by retrieved passages using your choice of search depth (1–20 sources).
- **Exact citations**: Every answer lists its sources with page numbers and match scores; clicking one opens the exact passage with highlights in the viewer.
- **Document viewer**: Sanitized Markdown rendering with page breaks, plus an Original tab for inline PDF preview and download/open links for other file types.
- **Dashboard & responsive UI**: Real library statistics, quick prompts, recent documents, light/dark themes, and a mobile-friendly app shell.

## Architecture

```
Document_Butler-RAG/
├── backend/                    FastAPI RAG API (Python)
│   ├── main.py                 App entry point, lifespan, CORS, startup checks
│   ├── app/
│   │   ├── api.py              Endpoint logic (upload, query, documents, files)
│   │   ├── routes.py           Route registrations
│   │   ├── rag_service.py      Chunking, indexing, retrieval, streaming, deletion
│   │   ├── file_loader.py      PDF/DOCX/MD/CSV/TXT loaders
│   │   ├── markdown_generator.py  Markdown + page markers for the viewer
│   │   ├── models.py           Pydantic request/response models
│   │   └── config.py           Environment-based settings (pydantic-settings)
│   ├── requirements.txt
│   ├── .env.example            Backend environment template
│   ├── uploads/                Local originals (git-ignored)
│   ├── markdown_files/         Generated markdown (git-ignored)
│   └── qdrant_data/            Embedded Qdrant storage (git-ignored)
└── frontend/                   Next.js 16 App Router UI (TypeScript, React 19)
    ├── app/
    │   ├── layout.tsx          Root layout, Geist fonts, theme boot script
    │   ├── (workspace)/        App shell routes: /, /library, /chat
    │   ├── error.tsx           Route error boundary
    │   └── not-found.tsx       404 page
    ├── components/             Chat, viewer, library, dashboard, layout, UI
    ├── lib/                    API client, sanitizer, markdown, highlight, hooks
    ├── tests/                  Sanitizer/markdown regression tests
    └── .env.example            Frontend environment template
```

**Backend stack:** FastAPI, LangChain, Qdrant (embedded local by default; remote Qdrant optional), HuggingFace `sentence-transformers` embeddings (default `all-MiniLM-L6-v2`, 384-dim), and Groq's OpenAI-compatible chat API.

**Frontend stack:** Next.js 16, React 19, Tailwind CSS v4, `marked` for Markdown, and DOMPurify for HTML sanitization. The browser calls the backend directly using `NEXT_PUBLIC_API_URL`; streaming answers use Server-Sent Events from `POST /query/stream`.

**Storage and data flow:**
1. Uploaded files are temporarily processed, then the original is saved in `backend/uploads/{doc_id}.{ext}` and extracted markdown in `backend/markdown_files/{doc_id}.md`.
2. Chunks and embeddings are stored in the Qdrant collection (`document_butler` by default) — embedded on disk in `backend/qdrant_data/` unless `QDRANT_URL` is set.
3. Questions retrieve the top `top_k` chunks, stream citations first, then stream the LLM answer. Deleting a document removes its chunks (local files remain on disk and can be cleaned up separately).

## Prerequisites

- Python 3.10+ (tested with a local virtual environment in `backend/venv`)
- Node.js 20+ and npm
- A Groq API key (https://console.groq.com) for the chat model

## Backend setup

Run backend commands from the `backend/` directory. Paths such as `.env`, `uploads`, `markdown_files`, and `qdrant_data` are resolved relative to the current working directory, so starting the server from the repository root will not pick up `backend/.env`.

```bash
cd backend
python -m venv venv

# Windows (PowerShell)
.\venv\Scripts\Activate.ps1
# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
```

Create `backend/.env` from the template and add your Groq API key:

```bash
# Windows
copy .env.example .env
# macOS/Linux
cp .env.example .env
```

```env
# Required: Groq API key (ChatOpenAI uses Groq's OpenAI-compatible endpoint)
# GROQ_API_KEY is preferred; OPENAI_API_KEY remains supported as a fallback.
GROQ_API_KEY=your_groq_api_key_here

# Chat model hosted by Groq
LLM_MODEL=openai/gpt-oss-20b

# Embeddings: "huggingface" (local/free, 384-dim) or "openai" (reuses the Groq/OpenAI key)
EMBEDDING_PROVIDER=huggingface

# CORS: comma-separated frontend origins. Default "*" for local development.
# CORS_ORIGINS=https://your-app.vercel.app,http://localhost:3000
CORS_ORIGINS=*

# Qdrant collection name
QDRANT_COLLECTION=document_butler

# --- Vector database: choose ONE mode ---
# Mode 1 (default): embedded local Qdrant — leave QDRANT_URL and QDRANT_API_KEY unset.
# Data is stored on disk at QDRANT_LOCAL_PATH (default: ./qdrant_data relative to backend/).
# QDRANT_LOCAL_PATH=qdrant_data

# Mode 2: remote Qdrant server / Qdrant Cloud — set these to use remote mode instead.
# QDRANT_URL=https://your-cluster-url.cloud.qdrant.io:6333
# QDRANT_API_KEY=your_qdrant_api_key_here

# Optional upload limit in MB (default 50; keep in mind the frontend UI also validates 50 MB)
# MAX_UPLOAD_SIZE_MB=50
```

The first startup downloads/caches the HuggingFace embedding model, which can take a moment.

Start the API (port 8001):

```bash
# From the backend/ directory
uvicorn main:app --reload --port 8001
# or, using the project virtual environment directly on Windows
.\venv\Scripts\python.exe -m uvicorn main:app --reload --port 8001
```

- Health check: http://localhost:8001/health
- Interactive API docs: http://localhost:8001/docs

### API endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Backend status, embedding provider, collection |
| `POST` | `/upload` | Upload and index one or more supported files |
| `POST` | `/query` | Non-streaming question answering with references |
| `POST` | `/query/stream` | Streaming SSE answer (`citations`, `token`, `done`, `error`) |
| `GET` | `/documents` | List indexed documents with chunk/page counts |
| `DELETE` | `/documents/{doc_id}` | Delete a document's chunks |
| `GET` | `/files/{doc_id}/markdown` | Extracted markdown for the viewer |
| `GET` | `/files/{doc_id}/original` | Original uploaded file (inline) |

## Frontend setup

```bash
cd frontend
npm install
```

Copy `frontend/.env.example` to `frontend/.env.local` and set the backend URL:

```env
# Base URL of the CiteWise FastAPI backend (defaults to http://localhost:8001)
NEXT_PUBLIC_API_URL=http://localhost:8001
```

`NEXT_PUBLIC_*` values are inlined at build time — set the production value before running `npm run build`.

Start the development server (port 3000):

```bash
npm run dev
```

Open http://localhost:3000. Routes:

- `/` — Dashboard (stats, quick ask, recent documents)
- `/library` — Document library and upload/delete management
- `/chat` — Ask questions, view streaming answers and citations; supports deep links such as `/chat?q=your%20question`

### Production build

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
npm run start
```

**Production HTTPS:** serve both the frontend and backend over HTTPS. Set `NEXT_PUBLIC_API_URL` to your `https://` API origin (for example `https://api.example.com`) before `npm run build`; if the frontend is served over HTTPS while the API URL is `http://`, browsers will block API requests and inline PDF previews as mixed content.

## Deploying the backend on Render

`render.yaml` in the repository root defines a Render Blueprint for the API:

- **Root directory:** `backend`
- **Build command:** `pip install --upgrade pip && pip install -r requirements.txt`
- **Start command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Health check path:** `/health`
- **Instance plan:** Starter or higher with a persistent disk mounted at `/var/data` (size 5 GB by default in the blueprint; adjust as needed)

Set these Render environment variables (never commit them):

| Key | Value |
|---|---|
| `PYTHON_VERSION` | `3.12.8` |
| `GROQ_API_KEY` | Your Groq API key (secret) |
| `LLM_MODEL` | `openai/gpt-oss-20b` |
| `EMBEDDING_PROVIDER` | `huggingface` |
| `QDRANT_COLLECTION` | `document_butler` |
| `QDRANT_LOCAL_PATH` | `/var/data/qdrant_data` |
| `UPLOAD_DIR` | `/var/data/uploads_tmp` |
| `UPLOADS_DIR` | `/var/data/uploads` |
| `MARKDOWN_DIR` | `/var/data/markdown_files` |
| `HF_HOME` | `/var/data/hf_cache` |
| `CORS_ORIGINS` | Your Vercel origin, e.g. `https://your-app.vercel.app` (comma-separate multiple origins) |

`PORT` is provided automatically by Render; do not set it manually. The embedded Qdrant database, uploaded originals, generated markdown, and HuggingFace model cache all live on the persistent disk under `/var/data`. Without a persistent disk, Render's filesystem is ephemeral and indexed documents/data will be lost on redeploy or restart. Embedded local Qdrant requires a single instance/process; use remote Qdrant (`QDRANT_URL`, `QDRANT_API_KEY`) if you need to scale out.

For the Vercel frontend, set `NEXT_PUBLIC_API_URL=https://<your-render-service>.onrender.com` before building, and set `CORS_ORIGINS` on Render to the Vercel production URL (and any custom domain). CORS still uses `*` only if `CORS_ORIGINS` is left unset; set an explicit allowlist in production. There is no authentication in the backend yet, so add auth/rate limiting before exposing it broadly.

## Data and security notes

- Never commit `backend/.env` or any real API keys. Only `.env.example` templates are tracked.
- Uploaded documents (`backend/uploads/`), generated markdown (`backend/markdown_files/`), temporary uploads (`backend/uploads_tmp/`), the local Qdrant database (`qdrant_data/`), virtual environments, `node_modules/`, and build output are git-ignored.
- Markdown from AI answers and uploaded documents is sanitized before rendering. The existing local upload directories were untracked from Git, but they may still exist in earlier commit history — see the repository history before pushing publicly.
- Chat scope is honest about current backend capabilities: questions search across **all** indexed documents. Chat history is kept in the browser for the current session only.
