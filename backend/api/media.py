import re
import uuid
import subprocess
from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import FileResponse
from pathlib import Path
from backend.config import UPLOADS_DIR, ASSETS_DIR, CUSTOM_BGM_DIR
from backend.services.storage_service import StorageService
from backend.database.db import get_db_connection

router = APIRouter(prefix="/api/media", tags=["Media Storage"])

AUDIO_EXTENSIONS = {".wav", ".mp3", ".m4a", ".ogg", ".webm"}
VIDEO_EXTENSIONS = {".mp4", ".mov", ".webm", ".avi", ".mkv"}

def _list_media_rows():
    conn = get_db_connection()
    try:
        rows = conn.execute("SELECT * FROM media ORDER BY created_at DESC LIMIT 100").fetchall()
        items = []
        for r in rows:
            fp = Path(r["file_path"])
            ext = fp.suffix.lower()
            is_video = r["media_type"] == "video" or ext in VIDEO_EXTENSIONS
            is_audio = r["media_type"] == "audio" or ext in AUDIO_EXTENSIONS
            items.append({
                "id": r["id"],
                "name": r["filename"],
                "filename": r["original_name"],
                "url": f"/api/media/files/{r['filename']}",
                "path": r["file_path"],
                "file_path": r["file_path"],
                "media_type": r["media_type"],
                "file_size": r["file_size"],
                "size_kb": round((r["file_size"] or 0) / 1024.0, 1),
                "is_video": is_video and not is_audio,
                "is_audio": is_audio,
                "created_at": str(r["created_at"])
            })
        return items
    finally:
        conn.close()

def _list_audio_track_dicts():
    tracks = []
    seen = set()
    for directory, is_custom in [(CUSTOM_BGM_DIR, True), (ASSETS_DIR / "audio", False)]:
        if directory.exists():
            for f in sorted(directory.iterdir()):
                if f.is_file() and f.suffix.lower() in {".wav", ".mp3", ".m4a", ".ogg"}:
                    if f.name in seen:
                        continue
                    seen.add(f.name)
                    title = f.stem.replace("_", " ").replace("-", " ").title()
                    tracks.append({
                        "id": f.name,
                        "name": title,
                        "title": title,
                        "filename": f.name,
                        "url": f"/api/media/audio-tracks/{f.name}",
                        "file_path": str(f),
                        "is_custom": is_custom
                    })
    return tracks

@router.post("/upload")
async def upload_media(file: UploadFile = File(...)):
    """Uploads media (images, videos, or audio) safely with format and size checking."""
    media_id, relative_url, abs_path = await StorageService.save_upload(file)
    return {
        "id": media_id,
        "filename": file.filename,
        "url": relative_url,
        "file_path": abs_path
    }

@router.get("")
def list_uploaded_media():
    """Returns library of all uploaded media items (legacy raw array)."""
    return _list_media_rows()

@router.get("/library")
def get_media_library():
    """Returns library of uploaded media items wrapped in { media: [...] }."""
    return {"media": _list_media_rows()}

@router.delete("/{media_id}")
def delete_uploaded_media(media_id: str):
    """Deletes an uploaded media item from storage and database."""
    if not StorageService.delete_media(media_id):
        raise HTTPException(status_code=404, detail="Media item not found")
    return {"success": True, "message": "Media deleted"}

@router.get("/audio/tracks")
def list_audio_tracks_legacy():
    """Returns available background music tracks (legacy raw array)."""
    return _list_audio_track_dicts()

@router.get("/audio-tracks")
def list_audio_tracks():
    """Returns available background music tracks wrapped in { tracks: [...] }."""
    return {"tracks": _list_audio_track_dicts()}

@router.post("/audio-tracks/upload")
async def upload_bgm_track(file: UploadFile = File(...)):
    """Uploads a custom background music track and normalizes it to 44.1kHz WAV."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="Filename cannot be empty")
    orig_name = Path(file.filename).name
    ext = Path(orig_name).suffix.lower()
    if ext not in AUDIO_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported audio format '{ext}'. Allowed: .wav, .mp3, .m4a, .ogg, .webm")

    content = await file.read()
    if len(content) > 50 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Audio file exceeds 50MB limit")

    safe_stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(orig_name).stem).strip("_")[:40] or "custom_bgm"
    short_id = str(uuid.uuid4())[:6]
    raw_path = CUSTOM_BGM_DIR / f"_tmp_{short_id}{ext}"
    wav_filename = f"{safe_stem}_{short_id}.wav"
    wav_path = CUSTOM_BGM_DIR / wav_filename

    try:
        raw_path.write_bytes(content)
        res = subprocess.run(
            ["ffmpeg", "-y", "-i", str(raw_path), "-ar", "44100", "-ac", "2", "-c:a", "pcm_s16le", str(wav_path)],
            capture_output=True, text=True, timeout=45
        )
        if res.returncode != 0 or not wav_path.exists():
            raise HTTPException(status_code=500, detail=f"Failed to convert BGM audio: {res.stderr[:200]}")
    finally:
        if raw_path.exists():
            try:
                raw_path.unlink()
            except Exception:
                pass

    title = safe_stem.replace("_", " ").title()
    return {
        "id": wav_filename,
        "name": title,
        "title": title,
        "filename": wav_filename,
        "url": f"/api/media/audio-tracks/{wav_filename}",
        "file_path": str(wav_path),
        "is_custom": True
    }

@router.get("/audio-tracks/{filename}")
def get_audio_track_file(filename: str):
    """Streams a built-in or custom BGM track safely."""
    for directory in [CUSTOM_BGM_DIR, ASSETS_DIR / "audio"]:
        target = (directory / filename).resolve()
        if StorageService.is_safe_path(directory, target) and target.exists() and target.is_file():
            return FileResponse(str(target))
    raise HTTPException(status_code=404, detail="Audio track not found")

@router.get("/files/{filename}")
@router.get("/file/{filename}")
def get_media_file(filename: str):
    """Safely serves uploaded media file, rejecting path traversal attempts."""
    target_path = (UPLOADS_DIR / filename).resolve()
    if not StorageService.is_safe_path(UPLOADS_DIR, target_path) or not target_path.exists():
        raise HTTPException(status_code=404, detail="Media file not found or invalid path")
    return FileResponse(str(target_path))
