import os
from pathlib import Path

# Base Paths
BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent

DATA_DIR = Path(os.getenv("DATA_DIR", PROJECT_ROOT / "data")).resolve()
OUTPUT_DIR = Path(os.getenv("OUTPUT_DIR", PROJECT_ROOT / "output")).resolve()
ASSETS_DIR = Path(os.getenv("ASSETS_DIR", PROJECT_ROOT / "assets")).resolve()
UPLOADS_DIR = DATA_DIR / "uploads"
TEMP_DIR = DATA_DIR / "temp"
CUSTOM_VOICES_DIR = DATA_DIR / "custom_voices"
CUSTOM_BGM_DIR = DATA_DIR / "custom_bgm"

# Database
DB_PATH = DATA_DIR / "studio.db"

# Server Host & Port
HOST = os.getenv("HOST", "127.0.0.1")
PORT = int(os.getenv("PORT", "8000"))

# External Integrations
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2:1b")
COMFYUI_URL = os.getenv("COMFYUI_URL", "http://127.0.0.1:8188")
MUSE_TALK_WORKER_URL = os.getenv("MUSE_TALK_WORKER_URL", "http://localhost:8088")

# Hardware & Concurrency (8GB RAM optimization)
MAX_CPU_CONCURRENCY = int(os.getenv("MAX_CPU_CONCURRENCY", "1"))
DEFAULT_RESOLUTION = os.getenv("DEFAULT_RESOLUTION", "720x1280")
DEFAULT_FPS = int(os.getenv("DEFAULT_FPS", "30"))

# Ensure directories exist
for folder in [DATA_DIR, OUTPUT_DIR, ASSETS_DIR, UPLOADS_DIR, TEMP_DIR, CUSTOM_VOICES_DIR, CUSTOM_BGM_DIR]:
    folder.mkdir(parents=True, exist_ok=True)
