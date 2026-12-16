# config.py — Settings for CiteWise.
# Reads from .env automatically via pydantic-settings.

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Groq API key (used with Groq's OpenAI-compatible endpoint in main.py).
    # GROQ_API_KEY is preferred; OPENAI_API_KEY is kept as a fallback for
    # existing local .env files.
    groq_api_key: str | None = None
    openai_api_key: str | None = None
    llm_model: str = "openai/gpt-oss-20b"

    # CORS: comma-separated list of allowed frontend origins.
    # Default "*" preserves local development; set explicit origins in production.
    cors_origins: str = "*"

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

    @property
    def llm_api_key(self) -> str:
        """Return the Groq API key, raising a clear error if neither env var is set."""
        api_key = (self.groq_api_key or "").strip() or (self.openai_api_key or "").strip()
        if not api_key:
            raise RuntimeError(
                "Missing Groq API key. Set GROQ_API_KEY (or OPENAI_API_KEY) "
                "in the environment before starting the server."
            )
        return api_key

    @property
    def cors_origin_list(self) -> list[str]:
        origins = [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]
        return origins or ["*"]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"


settings = Settings()
