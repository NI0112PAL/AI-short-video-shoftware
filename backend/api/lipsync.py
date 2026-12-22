import uuid
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from fastapi.responses import FileResponse

from backend.config import TEMP_DIR, OUTPUT_DIR
from backend.engines.lipsync_engine import LipSyncEngine

router = APIRouter(prefix="/api/lipsync", tags=["Lip-Sync GPU Adapter"])

ALLOWED_FACE_EXT = {".png", ".jpg", ".jpeg", ".webp", ".mp4", ".mov"}
ALLOWED_AUDIO_EXT = {".wav", ".mp3", ".m4a", ".ogg", ".webm"}


@router.get("/status")
def lipsync_status(worker_url: Optional[str] = None):
    """Checks whether an external MuseTalk/Wav2Lip GPU worker is online."""
    return LipSyncEngine.check_worker_status(worker_url)


@router.post("/generate")
async def generate_lipsync(
    face: UploadFile = File(...),
    audio: UploadFile = File(...),
    consent_granted: bool = Form(False),
    worker_url: Optional[str] = Form(None),
):
    """Dispatches a face + speech audio job to the configured GPU lip-sync worker."""
    face_ext = Path(face.filename or "face.png").suffix.lower()
    audio_ext = Path(audio.filename or "speech.wav").suffix.lower()
    if face_ext not in ALLOWED_FACE_EXT:
        raise HTTPException(status_code=400, detail=f"Unsupported face format '{face_ext}'.")
    if audio_ext not in ALLOWED_AUDIO_EXT:
        raise HTTPException(status_code=400, detail=f"Unsupported audio format '{audio_ext}'.")

    job_id = uuid.uuid4().hex[:10]
    tmp_face = TEMP_DIR / f"ls_face_{job_id}{face_ext}"
    tmp_audio = TEMP_DIR / f"ls_audio_{job_id}{audio_ext}"
    out_mp4 = OUTPUT_DIR / f"lipsync_{job_id}.mp4"

    try:
        tmp_face.write_bytes(await face.read())
        tmp_audio.write_bytes(await audio.read())

        result = LipSyncEngine.process_lipsync(
            face_media_path=str(tmp_face),
            speech_audio_path=str(tmp_audio),
            output_video_path=str(out_mp4),
            user_consent_granted=consent_granted,
            worker_url=worker_url or None,
        )
        if not result.get("success"):
            raise HTTPException(
                status_code=503 if result.get("status") == "Hardware unavailable" else 400,
                detail=result.get("error") or "Lip-sync generation failed.",
            )
        return FileResponse(str(out_mp4), media_type="video/mp4", filename=f"lipsync_{job_id}.mp4")
    finally:
        for p in (tmp_face, tmp_audio):
            if p.exists():
                try:
                    p.unlink()
                except Exception:
                    pass
