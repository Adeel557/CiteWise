# main.py — Entry point for the CiteWise API.
# Creates the FastAPI app, handles startup/shutdown, includes all routes.
#
# Run from the backend/ directory (relative paths such as .env, uploads,
# markdown_files, and qdrant_data are resolved from the working directory):
#   cd backend
#   .\venv\Scripts\python.exe -m uvicorn main:app --reload --port 8001
#
# Frontend: start the Next.js app in ../frontend (see ../README.md).

import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from langchain_openai import ChatOpenAI
from qdrant_client import QdrantClient

from app.api import app_state
from app.config import settings
from app.rag_service import get_embeddings
from app.routes import router

logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(message)s")
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load all shared resources once at startup."""
    llm_api_key = settings.llm_api_key  # validate early without logging the key

    for d in [settings.upload_dir, settings.uploads_dir, settings.markdown_dir]:
        Path(d).mkdir(parents=True, exist_ok=True)

    logger.info("Loading embedding model...")
    app_state["embeddings"] = get_embeddings(settings.embedding_provider)

    if settings.qdrant_url:
        logger.info("Connecting to remote Qdrant...")
        app_state["qdrant_client"] = QdrantClient(
            url=settings.qdrant_url,
            api_key=settings.qdrant_api_key,
        )
    else:
        logger.info(f"Using embedded local Qdrant at '{settings.qdrant_local_path}'...")
        Path(settings.qdrant_local_path).mkdir(parents=True, exist_ok=True)
        app_state["qdrant_client"] = QdrantClient(path=settings.qdrant_local_path)

    logger.info("Connecting to LLM (via Groq API)...")
    app_state["llm"] = ChatOpenAI(
        model=settings.llm_model, 
        temperature=0, 
        api_key=llm_api_key,
        base_url="https://api.groq.com/openai/v1"
    )

    logger.info("CiteWise ready.")
    yield

    client = app_state.get("qdrant_client")
    if client is not None:
        client.close()
    app_state.clear()
    logger.info("Server shut down.")


app = FastAPI(
    title       = "CiteWise API",
    description = "Upload files → Ask questions → See exact citations → Open file viewer",
    version     = "2.0.0",
    lifespan    = lifespan,
)

cors_origins = settings.cors_origin_list
logger.info("CORS allowed origins: %s", ", ".join(cors_origins))
app.add_middleware(CORSMiddleware, allow_origins=cors_origins, allow_methods=["*"], allow_headers=["*"])
app.include_router(router)

if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "8001"))
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=port,
        reload=os.getenv("PORT") is None,
    )
