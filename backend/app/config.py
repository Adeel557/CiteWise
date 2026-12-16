# config.py — Settings for CiteWise.
# Reads from .env automatically via pydantic-settings.

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # OpenAI (used with Groq's OpenAI-compatible endpoint in main.py)
    openai_api_key: str
    llm_model: str = "openai/gpt-oss-20b"

    # Embeddings: "huggingface" (free, 384-dim) | "openai" (paid, 1536-dim)
    embedding_provider: str = "huggingface"

    # Qdrant
    # If qdrant_url is set, connect to a remote Qdrant server (e.g. Qdrant Cloud).
    # If qdrant_url is omitted/empty, use an embedded local Qdrant database stored
    # on disk at qdrant_local_path (no Docker or cloud account required).
    qdrant_url: str | None = None
    qdrant_api_key: str | None = None
    qdrant_local_path: str = "qdrant_data"
    qdrant_collection: str = "document_butler"

    # File storage
    upload_dir: str = "uploads_tmp"       # Temp folder during processing (files deleted after)
    uploads_dir: str = "uploads"          # Permanent storage for original uploaded files
    markdown_dir: str = "markdown_files"  # Generated markdown file per uploaded document
    max_upload_size_mb: int = 50

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"


settings = Settings()
