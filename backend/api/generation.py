from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from backend.services.generation_service import GenerationService
from backend.services.bulk_generation_service import BulkGenerationService
from backend.engines.director_engine import DirectorEngine
from backend.engines.identity_lock import IdentityLockEngine
from backend.engines.templates_engine import TemplatesEngine, PRODUCTION_TEMPLATES
from backend.services.project_service import ProjectService
from backend.models.project import ProjectCreate
from backend.models.scene import SceneCreate

router = APIRouter(prefix="/api/generation", tags=["AI & Script Generation"])


class GenerationWizardRequest(BaseModel):
    topic: str = Field(..., min_length=1)
    language: str = "en"
    duration: int = 30
    aspect_ratio: str = "9:16"
    resolution: str = "720x1280"
    style: str = "Cinematic"
    narrator_voice: str = "default"
    voice_provider: str = "auto"
    speech_rate: float = 1.0
    speech_pitch: float = 1.0
    subtitle_style: str = "social_bold"
    color_preset: str = "none"
    bgm_track: str = "ambient_cinematic.wav"
    scene_count: int = 4
    has_subtitles: bool = True
    has_bgm: bool = True
    use_ollama: bool = False


class DirectorRequest(BaseModel):
    prompt: str = Field(..., min_length=2)
    duration: Optional[int] = None
    language: Optional[str] = None
    aspect_ratio: Optional[str] = None
    style: Optional[str] = None
    narrator_voice: Optional[str] = None
    speech_rate: float = 1.0
    speech_pitch: float = 1.0
    subtitle_style: Optional[str] = None
    color_preset: Optional[str] = None
    bgm_track: Optional[str] = None
    use_ollama: bool = False


class InstantiateTemplateRequest(BaseModel):
    custom_title: str = ""
    language: str = "en"
    narrator_voice: str = "default"


class BulkItemInput(BaseModel):
    topic: Optional[str] = None
    prompt: Optional[str] = None
    duration: Optional[int] = None
    language: Optional[str] = None
    aspect_ratio: Optional[str] = None
    style: Optional[str] = None
    narrator_voice: Optional[str] = None


class BulkRequest(BaseModel):
    prompts: Optional[List[str]] = None
    items: Optional[List[BulkItemInput]] = None
    duration: int = 30
    aspect_ratio: str = "9:16"
    style: str = "Cinematic"
    language: str = "en"
    narrator_voice: str = "default"
    use_ollama: bool = False


@router.post("/wizard")
def generate_project_wizard(data: GenerationWizardRequest):
    """Generates complete project with structured scenes and returns project metadata."""
    try:
        result = GenerationService.generate_full_project(
            topic=data.topic,
            language=data.language,
            duration=data.duration,
            aspect_ratio=data.aspect_ratio,
            resolution=data.resolution,
            style=data.style,
            narrator_voice=data.narrator_voice,
            voice_provider=data.voice_provider,
            speech_rate=data.speech_rate,
            speech_pitch=data.speech_pitch,
            subtitle_style=data.subtitle_style,
            color_preset=data.color_preset,
            bgm_track=data.bgm_track,
            scene_count=data.scene_count,
            has_subtitles=data.has_subtitles,
            has_bgm=data.has_bgm,
            use_ollama=data.use_ollama
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Generation failed: {str(e)}")


@router.post("/director")
def run_director_orchestrator(data: DirectorRequest):
    """
    Production Director Orchestrator: analyzes natural language prompt into
    a multi-stage production plan and creates an editable project.
    """
    try:
        return DirectorEngine.create_directed_project(
            user_prompt=data.prompt,
            use_ollama=data.use_ollama,
            duration=data.duration,
            language=data.language,
            aspect_ratio=data.aspect_ratio,
            style=data.style,
            narrator_voice=data.narrator_voice,
            speech_rate=data.speech_rate,
            speech_pitch=data.speech_pitch,
            subtitle_style=data.subtitle_style,
            color_preset=data.color_preset,
            bgm_track=data.bgm_track
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Director pipeline failed: {str(e)}")


@router.get("/templates")
def list_production_templates():
    """Returns list of 8 production-ready reusable video short templates."""
    return {"templates": TemplatesEngine.list_templates()}


@router.post("/templates/{template_id}/instantiate")
def instantiate_template(template_id: str, data: Optional[InstantiateTemplateRequest] = None):
    """Creates a new editable project from a pre-configured production template."""
    tmpl = PRODUCTION_TEMPLATES.get(template_id)
    if not tmpl:
        raise HTTPException(status_code=404, detail="Template not found")

    title = (data.custom_title.strip() if data and data.custom_title else "") or tmpl["name"]
    language = (data.language if data and data.language else "en")
    narrator_voice = (data.narrator_voice if data and data.narrator_voice else "default")

    project = ProjectService.create_project(
        ProjectCreate(
            title=title,
            topic=tmpl["description"],
            language=language,
            duration=int(round(sum(s["duration_seconds"] for s in tmpl["scenes"]))),
            aspect_ratio=tmpl["aspect_ratio"],
            resolution=tmpl["resolution"],
            style=tmpl["style"],
            narrator_voice=narrator_voice,
            speech_rate=tmpl.get("speech_rate", 1.0),
            subtitle_style=tmpl["subtitle_style"],
            color_preset=tmpl["color_preset"],
            bgm_track=tmpl["bgm_track"],
            has_subtitles=True,
            has_bgm=True
        )
    )

    created_scenes = []
    for s in tmpl["scenes"]:
        sc = ProjectService.create_scene(
            project_id=project.id,
            data=SceneCreate(
                scene_number=s["scene_number"],
                duration_seconds=s["duration_seconds"],
                dialogue=s["dialogue"],
                visual_prompt=s["visual_prompt"],
                camera_movement=s.get("camera_movement", "slow_zoom"),
                transition=s.get("transition", "fade"),
                color_preset=s.get("color_preset", tmpl["color_preset"]),
                crop_mode="cover",
                subtitle=s.get("subtitle", s["dialogue"])
            )
        )
        created_scenes.append(sc)

    return {
        "project": project,
        "scenes": created_scenes
    }


# --- Bulk Generation Endpoints ---

class IdentityPromptRequest(BaseModel):
    prompt: str = ""
    motion_strength: str = "subtle"  # locked, subtle, gentle
    has_reference_image: bool = True
    camera_movement: str = "subtle_push"


@router.post("/identity-prompt")
def build_identity_locked_prompt(data: IdentityPromptRequest):
    """Returns realism + strict face/body preservation prompt, negative prompt, and safe I2V settings."""
    return IdentityLockEngine.build_locked_i2v_spec(
        user_prompt=data.prompt,
        motion_strength=data.motion_strength,
        has_reference_image=data.has_reference_image,
        camera_movement=data.camera_movement
    )


@router.post("/bulk")
def create_bulk_generation_batch(data: BulkRequest):
    """Submits a batch of prompts/items for sequential queue generation (single CPU safe)."""
    items_payload = [item.model_dump() for item in data.items] if data.items else None
    if not data.prompts and not items_payload:
        raise HTTPException(status_code=400, detail="Prompts or items list cannot be empty")
    try:
        batch = BulkGenerationService.create_batch(
            prompts=data.prompts,
            items=items_payload,
            duration=data.duration,
            aspect_ratio=data.aspect_ratio,
            style=data.style,
            language=data.language,
            narrator_voice=data.narrator_voice,
            use_ollama=data.use_ollama
        )
        return {
            **batch,
            "message": f"Queued {batch['total_items']} videos (1 active CPU render at a time)."
        }
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))


@router.get("/bulk")
def list_bulk_batches():
    return {"batches": BulkGenerationService.list_batches()}


@router.get("/bulk/{batch_id}")
def get_bulk_batch_status(batch_id: str):
    batch = BulkGenerationService.get_batch(batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return batch


@router.post("/bulk/{batch_id}/cancel")
def cancel_bulk_batch(batch_id: str):
    success = BulkGenerationService.cancel_batch(batch_id)
    if not success:
        raise HTTPException(status_code=404, detail="Batch not found")
    return {"success": True, "message": "Batch cancelled"}


@router.post("/bulk/{batch_id}/retry")
def retry_bulk_batch(batch_id: str):
    batch = BulkGenerationService.retry_failed(batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return batch
