# CiteWise Frontend

Next.js 16 (App Router) frontend for **CiteWise**, a document RAG workspace with grounded answers, citations, and an in-app document viewer. See the repository root `README.md` for full-stack architecture and backend setup.

## Tech stack

- Next.js 16 + React 19 + TypeScript
- Tailwind CSS v4
- `marked` for Markdown rendering and `dompurify` for HTML sanitization
- `lucide-react` icons, `geist` fonts
- Node's built-in test runner with `tsx` + `jsdom` for sanitizer regression tests

## Structure

```
app/
├── layout.tsx            Root layout, metadata, Geist fonts, theme boot script
├── globals.css           Design tokens, dark mode, animations, markdown styles
├── error.tsx             Global error boundary
├── not-found.tsx         404 page
└── (workspace)/
    ├── layout.tsx        WorkspaceProvider + AppShell + upload/drop overlays
    ├── page.tsx          Dashboard (/)
    ├── library/page.tsx  Document library (/library)
    └── chat/page.tsx     Ask AI (/chat, supports ?q= deep links)
components/
├── chat/                 Chat view, composer, messages, markdown answer, sources
├── dashboard/            Dashboard stats, quick ask, recent documents
├── layout/               App shell (sidebar, mobile drawer, topbar, theme)
├── library/              Library view, upload dialog, global drop overlay
├── providers/            Workspace, theme, and toast providers
├── ui/                   Primitives and accessible dialogs
└── viewer/               Sources/document side panel with highlighting
lib/
├── api.ts                Typed backend client + SSE streaming parser
├── markdown.ts           Shared marked configuration + sanitized rendering
├── sanitize.ts           DOMPurify-based HTML sanitizer
├── highlight.ts          Citation highlighting in rendered markdown
├── types.ts              Shared TypeScript types
├── utils.ts              Formatting and utility helpers
└── hooks/                Health polling and sequential upload queue
tests/
└── sanitize.test.mjs     XSS/sanitization regression tests
```

## Environment variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8001
```

- `NEXT_PUBLIC_API_URL` is the base URL of the FastAPI backend. If unset it defaults to `http://localhost:8001`.
- It is inlined at build time, so restart/re-run the build after changing it.
- **Production HTTPS:** set `NEXT_PUBLIC_API_URL` to an `https://` URL before `npm run build`. Serving the frontend over HTTPS while calling an `http://` API causes mixed-content errors (including blocked inline PDF previews).

## Scripts

Run from the `frontend/` directory:

```bash
npm run dev       # Start Next.js development server on http://localhost:3000
npm run build     # Production build
npm run start     # Start production server
npm run lint      # ESLint
npx tsc --noEmit  # TypeScript check
npm test          # Sanitizer/markdown regression tests
```

The backend should be running separately from the `backend/` directory on port 8001 (see root `README.md`).
