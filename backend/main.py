import shutil
try:
    import psutil
except ImportError:
    psutil = None
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.config import DATA_DIR, OUTPUT_DIR, HOST, PORT
from backend.database.db import init_db
from backend.services.job_service import JobService
from backend.engines.render_engine import RenderEngine
from backend.engines.voice_engine import VoiceEngine
from backend.engines.lipsync_engine import LipSyncEngine
from backend.integrations.gpu_provider import GPUProvider

from backend.api.projects import router as projects_router
from backend.api.generation import router as generation_router
from backend.api.media import router as media_router
from backend.api.voices import router as voices_router
from backend.api.jobs import router as jobs_router
from backend.api.lipsync import router as lipsync_router

app = FastAPI(
    title="AI Shorts Studio API",
    description="Modular, production-oriented backend for AI Shorts Studio",
    version="1.0.0"
)

# Enable CORS for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Routers
app.include_router(projects_router)
app.include_router(generation_router)
app.include_router(media_router)
app.include_router(voices_router)
app.include_router(jobs_router)
app.include_router(lipsync_router)

@app.on_event("startup")
def startup_event():
    init_db()
    JobService.ensure_workers()

@app.get("/api/health", tags=["System"])
def health_check():
    """Returns application health, disk usage, and memory usage."""
    # Disk space
    disk_total, disk_used, disk_free = shutil.disk_usage(str(DATA_DIR))
    
    # Memory
    mem = psutil.virtual_memory() if hasattr(psutil, "virtual_memory") else None
    
    return {
        "status": "healthy",
        "app_name": "AI Shorts Studio",
        "version": "1.0.0",
        "disk_free_gb": round(disk_free / (1024 ** 3), 2),
        "disk_total_gb": round(disk_total / (1024 ** 3), 2),
        "ram_total_gb": round(mem.total / (1024 ** 3), 2) if mem else 8.0,
        "ram_available_gb": round(mem.available / (1024 ** 3), 2) if mem else 4.0,
        "ffmpeg_installed": RenderEngine.is_ffmpeg_installed()
    }

@app.get("/api/engines", tags=["System"])
def engine_availability():
    """Returns engine availability status across CPU, Voice, Subtitles, and GPU adapters."""
    gpu_info = GPUProvider.detect_hardware()
    voices = VoiceEngine.get_installed_voices()
    lipsync_worker = LipSyncEngine.check_worker_status()

    return {
        "engines": {
            "script_engine": {
                "template_mode": "Available (Offline deterministic)",
                "ollama_ai_mode": gpu_info["ollama_status"]
            },
            "storyboard_engine": {
                "status": "Available (CPU local)"
            },
            "voice_engine": {
                "status": "Available (Windows SAPI5 + Custom Voices)",
                "installed_voices_count": len(voices),
                "hindi_native_support": VoiceEngine.has_hindi_support(),
                "providers": VoiceEngine.get_provider_status()
            },
            "video_engine": {
                "cpu_ken_burns_slideshow": "Available (FFmpeg CPU)",
                "comfyui_worker": gpu_info["comfyui_status"]
            },
            "subtitle_engine": {
                "status": "Available (SRT & ASS Safe-area overlay)"
            },
            "render_engine": {
                "status": "Available" if RenderEngine.is_ffmpeg_installed() else "FFmpeg Missing",
                "default_preset": "720x1280 (9:16 Shorts)",
                "concurrency": "1 active render (8GB RAM safe)"
            },
            "lipsync_engine": lipsync_worker
        },
        "hardware": gpu_info
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host=HOST, port=PORT, reload=True)
