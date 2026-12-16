# CiteWise — AI Document Analyst

**Turn your documents into reliable answers with AI-powered search and verifiable citations.**

CiteWise is a Retrieval-Augmented Generation (RAG) application that allows users to upload documents, ask questions in natural language, and receive context-aware answers supported by relevant document citations.

Instead of searching through lengthy documents manually, CiteWise retrieves relevant information and presents it in an easy-to-understand format.

## Features

- **Document Library:** Upload and manage PDF, DOCX, Markdown, CSV, and TXT files.
- **AI-Powered Q&A:** Ask questions about your uploaded documents using natural language.
- **Grounded Responses:** Generate answers using retrieved document content.
- **Verifiable Citations:** View the document sources supporting AI-generated answers.
- **Document Viewer:** Open original documents and their extracted Markdown content.
- **Streaming Responses:** Receive AI responses progressively during local use.
- **Document Management:** View and delete uploaded documents.
- **Modern Interface:** Responsive dashboard, document library, chat interface, and citation viewer.

## Architecture

CiteWise uses a separate frontend and backend connected through REST APIs.

```text
CiteWise/
│
├── backend/
│   ├── app/
│   ├── uploads/
│   ├── markdown_files/
│   ├── qdrant_data/
│   ├── main.py
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── app/
│   ├── components/
│   ├── lib/
│   ├── package.json
│   └── ...
│
└── README.md
```

## Technology Stack

### Backend
- Python
- FastAPI
- LangChain
- Qdrant Vector Database
- Hugging Face Sentence Transformers
- Groq API

### Frontend
- Next.js 16
- React 19
- TypeScript
- Tailwind CSS v4
- Marked
- DOMPurify

### AI and Retrieval
- **Embedding Model:** `all-MiniLM-L6-v2`
- **LLM Provider:** Groq
- **Vector Database:** Qdrant
- **Retrieval Approach:** Retrieval-Augmented Generation (RAG)

## How It Works

1. **Upload:** The user uploads a supported document.
2. **Extraction:** The backend extracts and processes the document content.
3. **Chunking:** The extracted content is divided into smaller text chunks.
4. **Embedding:** Hugging Face generates vector embeddings for the chunks.
5. **Storage:** Embeddings are stored in Qdrant.
6. **Retrieval:** When a user asks a question, relevant chunks are retrieved.
7. **Generation:** Groq generates an answer using the retrieved context.
8. **Citations:** Relevant document sources are returned with the answer.

## Getting Started

Follow these instructions to run CiteWise locally.

### Prerequisites

Make sure you have installed:

- Python 3.10 or later
- Node.js 20 or later
- npm
- A Groq API key

### 1. Clone the Repository

```bash
git clone https://github.com/Adeel557/CiteWise.git
cd CiteWise
```

### 2. Backend Setup

Open a terminal and navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file inside the `backend` directory and configure your environment variables:

```env
GROQ_API_KEY=your_groq_api_key
CORS_ORIGINS=http://localhost:3000
PORT=8001
```

Start the backend:

```bash
uvicorn main:app --host 127.0.0.1 --port 8001 --reload
```

Backend API:

```text
http://127.0.0.1:8001
```

API documentation:

```text
http://127.0.0.1:8001/docs
```

### 3. Frontend Setup

Open a second terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env.local` file inside the `frontend` directory:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8001
```

Start the development server:

```bash
npm run dev
```

Open CiteWise in your browser:

```text
http://localhost:3000
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Check backend health |
| POST | `/upload` | Upload a document |
| POST | `/query` | Ask a question |
| POST | `/query/stream` | Ask a question with streaming response |
| GET | `/documents` | Retrieve uploaded documents |
| DELETE | `/documents/{id}` | Delete a document |
| GET | Document Markdown endpoint | Retrieve extracted Markdown |
| GET | Document original endpoint | Retrieve the original document |

Refer to the FastAPI Swagger documentation at `/docs` for the exact request and response schemas.

## Data Storage

CiteWise uses separate storage locations for different types of data:

| Data | Storage |
|---|---|
| Original documents | `backend/uploads/` |
| Extracted Markdown | `backend/markdown_files/` |
| Vector embeddings | `backend/qdrant_data/` |

Qdrant supports local embedded storage by default, with remote configuration also supported.

**Note:** Local storage is not automatically persistent across all hosting platforms. A deployment needs persistent storage to retain uploaded documents and vector data.

## Security Considerations

- Keep API keys and credentials in environment variables.
- Never commit your actual `backend/.env` file.
- Use `.env.example` for documenting required configuration.
- Document content is sanitized before being rendered in the frontend.
- Configure CORS to allow only the frontend origins you trust.
- Add authentication and rate limiting before exposing the backend publicly.

## Production Build

To build the frontend for production:

```bash
cd frontend
npm run build
```

To start the production frontend:

```bash
npm start
```

The backend can be run using a production ASGI server configuration appropriate for your hosting environment.

## Future Improvements

- User authentication and individual workspaces
- Persistent cloud document storage
- Improved document management
- Additional document formats
- More advanced retrieval and ranking strategies

## Author

**Muhammad Adil Tahir**

GitHub: [@Adeel557](https://github.com/Adeel557)

---

*Built with Python, FastAPI, Next.js, Qdrant, Hugging Face, and Groq.*
