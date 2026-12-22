import re
import uuid
import subprocess
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from backend.config import TEMP_DIR, CUSTOM_VOICES_DIR
from backend.engines.voice_engine import VoiceEngine, CustomVoiceService
from backend.engines.models_catalog import VOICE_MODELS, GRAPHICS_MODELS
from backend.engines.voice_matcher import detect_voice_from_text
from backend.services.project_service import ProjectService
from backend.services.storage_service import StorageService
from backend.models.scene import SceneUpdate

router = APIRouter(prefix="/api/voices", tags=["Voice Engine & Custom Voices"])

AUDIO_EXTENSIONS = {".wav", ".mp3", ".m4a", ".ogg", ".webm"}


class VoicePreviewRequest(BaseModel):
    voice_id: str = "default"
    text: str = "Welcome to AI Shorts Studio. This is a voice test."
    rate: float = Field(default=1.0, ge=0.5, le=2.0)
    pitch: float = Field(default=1.0, ge=0.65, le=1.5)
    volume: int = Field(default=100, ge=0, le=100)


class DetectVoiceRequest(BaseModel):
    text: str = ""
    fallback_voice_id: str = "model:male_narrator"


class CustomVoiceCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    provider: str = "preset"  # preset, recording, piper, edge
    base_voice_id: str = ""
    language: str = "en"
    gender: str = "Custom"
    rate: float = Field(default=1.0, ge=0.5, le=2.0)
    pitch: float = Field(default=1.0, ge=0.65, le=1.5)
    volume: int = Field(default=100, ge=0, le=100)
    model_path: str = ""
    notes: str = ""


class CustomVoiceUpdateRequest(BaseModel):
    name: Optional[str] = None
    base_voice_id: Optional[str] = None
    language: Optional[str] = None
    gender: Optional[str] = None
    rate: Optional[float] = Field(default=None, ge=0.5, le=2.0)
    pitch: Optional[float] = Field(default=None, ge=0.65, le=1.5)
    volume: Optional[int] = Field(default=None, ge=0, le=100)
    model_path: Optional[str] = None
    notes: Optional[str] = None


@router.get("")
def list_voices():
    """Lists all available custom voices, built-in male/female/child voice models, graphics models, and system voices."""
    custom_voices = CustomVoiceService.list_custom_voices()
    system_voices = VoiceEngine.get_system_voices()
    all_voices = custom_voices + list(VOICE_MODELS) + system_voices
    has_hindi = VoiceEngine.has_hindi_support()
    return {
        "voices": all_voices,
        "voice_models": list(VOICE_MODELS),
        "graphics_models": list(GRAPHICS_MODELS),
        "custom_voices": custom_voices,
        "providers": VoiceEngine.get_provider_status(),
        "has_hindi_native_support": has_hindi,
        "note": (
            "Includes built-in Adult Male, Adult Female, Male Child, and Female Child voice models "
            "matched automatically with Graphics Models. Create custom presets or record/upload narration per scene."
        )
    }


@router.get("/models")
def list_voice_and_graphics_models():
    """Returns built-in voice models (male/female/male_child/female_child/senior_male/senior_female) and matched graphics models."""
    return {
        "voice_models": list(VOICE_MODELS),
        "graphics_models": list(GRAPHICS_MODELS)
    }


@router.post("/detect-from-text")
def detect_voice_endpoint(data: DetectVoiceRequest):
    """Detects the matching character voice model directly from lyrics/dialogue text."""
    return detect_voice_from_text(data.text, fallback_voice_id=data.fallback_voice_id)


@router.post("/preview")
def preview_voice(data: VoicePreviewRequest):
    """Generates a test WAV audio sample to preview any system or custom voice."""
    preview_file = TEMP_DIR / f"preview_{uuid.uuid4().hex[:10]}.wav"
    try:
        # Auto-match character voice from text/lyrics when voice_id == "auto_text"
        speak_text = data.text
        effective_voice_id = data.voice_id
        effective_rate = data.rate
        effective_pitch = data.pitch
        if data.voice_id == "auto_text":
            match = detect_voice_from_text(data.text)
            effective_voice_id = match["voice_id"]
            speak_text = match["spoken_text"] or data.text
            effective_rate = 1.0
            effective_pitch = 1.0

        # If it's a recording custom voice with a sample file and default test text, play the sample!
        if effective_voice_id.startswith("custom:"):
            cv = CustomVoiceService.get_custom_voice(effective_voice_id)
            if cv and cv["provider"] == "recording" and cv["sample_audio_path"] and Path(cv["sample_audio_path"]).exists():
                VoiceEngine.normalize_uploaded_audio_to_wav(
                    cv["sample_audio_path"],
                    str(preview_file),
                    rate=effective_rate * cv["rate"] if abs(effective_rate - 1.0) > 0.02 else cv["rate"],
                    pitch=effective_pitch * cv["pitch"] if abs(effective_pitch - 1.0) > 0.02 else cv["pitch"],
                    volume=data.volume
                )
                return FileResponse(str(preview_file), media_type="audio/wav")

        VoiceEngine.synthesize_to_wav(
            text=speak_text,
            output_wav_path=str(preview_file),
            voice_id=effective_voice_id,
            rate=effective_rate,
            pitch=effective_pitch,
            volume=data.volume
        )
        return FileResponse(str(preview_file), media_type="audio/wav")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Voice synthesis preview failed: {str(e)}")


# --- Custom Voice Library CRUD ---

@router.get("/custom")
def list_custom_voices():
    return {"custom_voices": CustomVoiceService.list_custom_voices()}


@router.post("/custom")
def create_custom_voice_preset(data: CustomVoiceCreateRequest):
    """Creates a custom voice profile (tuned preset, Piper model, or Edge voice)."""
    return CustomVoiceService.create_custom_voice(
        name=data.name,
        provider=data.provider,
        base_voice_id=data.base_voice_id,
        language=data.language,
        gender=data.gender,
        rate=data.rate,
        pitch=data.pitch,
        volume=data.volume,
        model_path=data.model_path,
        notes=data.notes
    )


@router.post("/custom/upload")
async def create_custom_voice_with_sample(
    file: UploadFile = File(...),
    name: str = Form(...),
    language: str = Form("en"),
    gender: str = Form("Custom"),
    base_voice_id: str = Form(""),
    rate: float = Form(1.0),
    pitch: float = Form(1.0),
    volume: int = Form(100),
    notes: str = Form("")
):
    """Uploads or records a custom voice sample audio file and saves a reusable custom voice profile."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="Audio filename is required")
    orig_name = Path(file.filename).name
    ext = Path(orig_name).suffix.lower() or ".webm"
    if ext not in AUDIO_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported audio format '{ext}'. Allowed: .wav, .mp3, .m4a, .ogg, .webm")

    content = await file.read()
    if len(content) > 30 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Voice sample exceeds 30MB limit")

    safe_stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", name).strip("_")[:32] or "voice"
    short_id = uuid.uuid4().hex[:8]
    raw_path = CUSTOM_VOICES_DIR / f"_tmp_{short_id}{ext}"
    wav_path = CUSTOM_VOICES_DIR / f"{safe_stem}_{short_id}.wav"

    try:
        raw_path.write_bytes(content)
        VoiceEngine.normalize_uploaded_audio_to_wav(str(raw_path), str(wav_path), rate=1.0, pitch=1.0, volume=100)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Audio normalization failed: {str(e)}")
    finally:
        if raw_path.exists():
            try:
                raw_path.unlink()
            except Exception:
                pass

    return CustomVoiceService.create_custom_voice(
        name=name,
        provider="recording",
        base_voice_id=base_voice_id,
        language=language,
        gender=gender,
        rate=rate,
        pitch=pitch,
        volume=volume,
        sample_audio_path=str(wav_path),
        notes=notes
    )


@router.patch("/custom/{voice_id}")
def update_custom_voice(voice_id: str, data: CustomVoiceUpdateRequest):
    updated = CustomVoiceService.update_custom_voice(voice_id, data.model_dump(exclude_unset=True))
    if not updated:
        raise HTTPException(status_code=404, detail="Custom voice not found")
    return updated


@router.delete("/custom/{voice_id}")
def delete_custom_voice(voice_id: str):
    if not CustomVoiceService.delete_custom_voice(voice_id):
        raise HTTPException(status_code=404, detail="Custom voice not found")
    return {"success": True, "message": "Custom voice deleted"}


@router.get("/custom/{voice_id}/sample")
def get_custom_voice_sample(voice_id: str):
    cv = CustomVoiceService.get_custom_voice(voice_id)
    if not cv or not cv["sample_audio_path"]:
        raise HTTPException(status_code=404, detail="Voice sample not found")
    sample_path = Path(cv["sample_audio_path"]).resolve()
    if not StorageService.is_safe_path(CUSTOM_VOICES_DIR, sample_path) or not sample_path.exists():
        raise HTTPException(status_code=404, detail="Voice sample file missing")
    return FileResponse(str(sample_path), media_type="audio/wav")


# --- Per-Scene Custom Voiceover Upload / Recording ---

@router.post("/scene-audio/{scene_id}")
async def upload_scene_custom_audio(
    scene_id: str,
    file: UploadFile = File(...),
    sync_duration: bool = Form(True)
):
    """Attaches a custom uploaded or mic-recorded narration audio directly to a scene."""
    scene = ProjectService.get_scene(scene_id)
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")

    ext = Path(file.filename or "recording.webm").suffix.lower() or ".webm"
    if ext not in AUDIO_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported audio format '{ext}'. Allowed: .wav, .mp3, .m4a, .ogg, .webm")

    content = await file.read()
    if len(content) > 30 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Audio exceeds 30MB limit")

    short_id = uuid.uuid4().hex[:8]
    scene_dir = CUSTOM_VOICES_DIR / "scene_audio"
    scene_dir.mkdir(parents=True, exist_ok=True)
    raw_path = scene_dir / f"_tmp_{scene_id}_{short_id}{ext}"
    wav_path = scene_dir / f"scene_{scene_id}_{short_id}.wav"

    try:
        raw_path.write_bytes(content)
        VoiceEngine.normalize_uploaded_audio_to_wav(str(raw_path), str(wav_path))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process scene narration audio: {str(e)}")
    finally:
        if raw_path.exists():
            try:
                raw_path.unlink()
            except Exception:
                pass

    dur = VoiceEngine.measure_audio_duration(str(wav_path))
    update_fields = {"custom_audio_path": str(wav_path)}
    if sync_duration and dur > 0.5:
        update_fields["duration_seconds"] = round(min(60.0, max(scene.duration_seconds, dur + 0.3)), 1)

    updated = ProjectService.update_scene(scene_id, SceneUpdate(**update_fields))
    return {
        "scene": updated,
        "audio_duration": round(dur, 2),
        "audio_url": f"/api/voices/scene-audio/{scene_id}"
    }


@router.get("/scene-audio/{scene_id}")
def get_scene_custom_audio(scene_id: str):
    scene = ProjectService.get_scene(scene_id)
    if not scene or not scene.custom_audio_path:
        raise HTTPException(status_code=404, detail="No custom audio attached to this scene")
    audio_path = Path(scene.custom_audio_path).resolve()
    if not audio_path.exists():
        raise HTTPException(status_code=404, detail="Custom scene audio file missing")
    return FileResponse(str(audio_path), media_type="audio/wav")


@router.delete("/scene-audio/{scene_id}")
def delete_scene_custom_audio(scene_id: str):
    scene = ProjectService.get_scene(scene_id)
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")
    if scene.custom_audio_path:
        p = Path(scene.custom_audio_path)
        if p.exists() and CUSTOM_VOICES_DIR.resolve() in p.resolve().parents:
            try:
                p.unlink()
            except Exception:
                pass
    updated = ProjectService.update_scene(scene_id, SceneUpdate(custom_audio_path=""))
    return {"success": True, "scene": updated}
