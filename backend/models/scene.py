from pydantic import BaseModel, Field
from typing import Optional

class SceneCreate(BaseModel):
    scene_number: int = Field(..., ge=1)
    duration_seconds: float = Field(default=5.0, ge=1.0, le=60.0)
    dialogue: str = ""
    visual_prompt: str = ""
    camera_movement: str = "slow_zoom"  # slow_zoom, pan_left, pan_right, zoom_out, static
    transition: str = "fade"           # fade, wipe, slide, none
    color_preset: str = "none"         # none, cinematic_teal_orange, moody_monochrome, warm_vintage, cyberpunk_neon
    crop_mode: str = "cover"           # cover, contain
    subtitle: str = ""
    media_path: Optional[str] = ""
    custom_audio_path: Optional[str] = ""

class SceneUpdate(BaseModel):
    scene_number: Optional[int] = None
    duration_seconds: Optional[float] = None
    dialogue: Optional[str] = None
    visual_prompt: Optional[str] = None
    camera_movement: Optional[str] = None
    transition: Optional[str] = None
    color_preset: Optional[str] = None
    crop_mode: Optional[str] = None
    subtitle: Optional[str] = None
    media_path: Optional[str] = None
    custom_audio_path: Optional[str] = None

class SceneResponse(BaseModel):
    id: str
    project_id: str
    scene_number: int
    duration_seconds: float
    dialogue: str
    visual_prompt: str
    camera_movement: str
    transition: str
    color_preset: str = "none"
    crop_mode: str = "cover"
    subtitle: str
    media_path: str
    custom_audio_path: str = ""
    generated_audio_path: str
    generated_video_path: str
    created_at: str
