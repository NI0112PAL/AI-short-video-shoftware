from pydantic import BaseModel, Field
from typing import Optional, List

class ProjectCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=150)
    topic: Optional[str] = ""
    language: Optional[str] = "en"  # "en" or "hi"
    duration: Optional[int] = 30     # Total duration in seconds
    aspect_ratio: Optional[str] = "9:16"  # "9:16" or "16:9"
    resolution: Optional[str] = "720x1280"
    style: Optional[str] = "Cinematic"
    narrator_voice: Optional[str] = "default"
    voice_provider: Optional[str] = "auto"
    speech_rate: Optional[float] = 1.0
    speech_pitch: Optional[float] = 1.0
    subtitle_style: Optional[str] = "social_bold"
    color_preset: Optional[str] = "none"
    bgm_track: Optional[str] = "ambient_cinematic.wav"
    has_subtitles: Optional[bool] = True
    has_bgm: Optional[bool] = False

class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    topic: Optional[str] = None
    language: Optional[str] = None
    duration: Optional[int] = None
    aspect_ratio: Optional[str] = None
    resolution: Optional[str] = None
    style: Optional[str] = None
    narrator_voice: Optional[str] = None
    voice_provider: Optional[str] = None
    speech_rate: Optional[float] = None
    speech_pitch: Optional[float] = None
    subtitle_style: Optional[str] = None
    color_preset: Optional[str] = None
    bgm_track: Optional[str] = None
    has_subtitles: Optional[bool] = None
    has_bgm: Optional[bool] = None
    status: Optional[str] = None

class ProjectResponse(BaseModel):
    id: str
    title: str
    topic: str
    language: str
    duration: int
    aspect_ratio: str
    resolution: str
    style: str
    narrator_voice: str
    voice_provider: str = "auto"
    speech_rate: float = 1.0
    speech_pitch: float = 1.0
    subtitle_style: str = "social_bold"
    color_preset: str = "none"
    bgm_track: str = "ambient_cinematic.wav"
    has_subtitles: bool
    has_bgm: bool
    status: str
    created_at: str
    updated_at: str
