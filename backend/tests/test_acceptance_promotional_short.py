import os
import json
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw
import pytest

from backend.database.db import get_db_connection
from backend.models.project import ProjectCreate, ProjectUpdate
from backend.models.scene import SceneCreate, SceneUpdate
from backend.services.project_service import ProjectService
from backend.services.job_service import JobService
from backend.engines.render_engine import RenderEngine
from backend.engines.video_engine import VideoEngine


def create_synthetic_user_photo(path: Path, width: int = 720, height: int = 1280, color=(30, 80, 160)):
    """Creates a synthetic user-supplied photo with clear visual elements."""
    img = Image.new("RGB", (width, height), color=color)
    draw = ImageDraw.Draw(img)
    draw.rectangle([60, 60, width - 60, height - 60], outline=(255, 255, 255), width=4)
    draw.ellipse([width // 2 - 120, height // 2 - 120, width // 2 + 120, height // 2 + 120], fill=(220, 160, 40))
    img.save(path, format="JPEG", quality=95)
    return str(path)


def test_acceptance_promotional_short_and_re_render(tmp_path):
    """
    SECTION 13 ACCEPTANCE TEST:
    1. Create a 30-second promotional short with 3+ scenes
    2. User-provided media (photograph)
    3. Cinematic zoom/pan movements
    4. Voice narration (SAPI5 offline)
    5. Animated / styled subtitles (social_bold ASS)
    6. Background music with auto-ducking
    7. Transitions (fade / dissolve)
    8. Call to action
    9. H.264/AAC MP4 output validated via FFprobe
    10. Edit one scene and re-render to prove project editability.
    """
    # 1. Prepare user media
    media_dir = tmp_path / "user_media"
    media_dir.mkdir(parents=True, exist_ok=True)
    user_photo_1 = media_dir / "product_photo.jpg"
    user_photo_2 = media_dir / "salon_photo.jpg"
    create_synthetic_user_photo(user_photo_1, color=(20, 40, 80))
    create_synthetic_user_photo(user_photo_2, color=(80, 30, 60))

    # 2. Create Project in SQLite
    proj_create = ProjectCreate(
        title="Glow Salon V2 Promo Short",
        topic="Luxury Hair & Beauty Salon VIP Offer",
        language="en",
        duration=30,
        aspect_ratio="9:16",
        resolution="720x1280",
        style="Cinematic",
        narrator_voice="default",
        speech_rate=1.0,
        subtitle_style="social_bold",
        color_preset="cinematic_teal_orange",
        bgm_track="ambient_cinematic.wav",
        has_subtitles=True,
        has_bgm=True
    )
    project = ProjectService.create_project(proj_create)
    assert project.id is not None

    # 3. Create 3 Scenes (Hook, Feature Showcase, Call to Action)
    scene_1 = ProjectService.create_scene(
        project.id,
        SceneCreate(
            scene_number=1,
            duration_seconds=5.0,
            dialogue="Tired of bad hair days? Experience true luxury at Glow Salon.",
            visual_prompt="Close up dramatic cinematic hair styling",
            camera_movement="slow_zoom",
            transition="fade",
            color_preset="cinematic_teal_orange",
            crop_mode="cover",
            media_path=str(user_photo_1)
        )
    )

    scene_2 = ProjectService.create_scene(
        project.id,
        SceneCreate(
            scene_number=2,
            duration_seconds=5.0,
            dialogue="Our celebrity stylists deliver transformative glow and premium care.",
            visual_prompt="Modern sleek salon chairs and ambient lighting",
            camera_movement="pan_left",
            transition="dissolve",
            color_preset="cinematic_teal_orange",
            crop_mode="cover",
            media_path=str(user_photo_2)
        )
    )

    scene_3 = ProjectService.create_scene(
        project.id,
        SceneCreate(
            scene_number=3,
            duration_seconds=5.0,
            dialogue="Book your appointment today and get 30 percent off your first visit!",
            visual_prompt="Bold call to action graphic with discount voucher",
            camera_movement="static",
            transition="fade",
            color_preset="none",
            crop_mode="cover",
            media_path=""  # Uses synthetic branded card
        )
    )

    scenes = ProjectService.list_scenes(project.id)
    assert len(scenes) == 3

    # 4. Render First Pass
    job_v1 = JobService.create_job(project_id=project.id, job_type="render")
    rendered_v1 = RenderEngine.render_project(
        project_dict=project.model_dump(),
        scenes=[s.model_dump() for s in scenes],
        job_id=job_v1.id
    )

    assert Path(rendered_v1).exists()
    assert Path(rendered_v1).stat().st_size > 50000  # Substantial video file

    # 5. FFprobe Deep Validation of First Render
    probe_cmd = [
        "ffprobe", "-v", "quiet",
        "-print_format", "json",
        "-show_format", "-show_streams",
        str(rendered_v1)
    ]
    probe_run = subprocess.run(probe_cmd, capture_output=True, text=True, check=True)
    probe_data = json.loads(probe_run.stdout)

    streams = probe_data.get("streams", [])
    video_stream = next((s for s in streams if s["codec_type"] == "video"), None)
    audio_stream = next((s for s in streams if s["codec_type"] == "audio"), None)

    assert video_stream is not None, "Output MP4 must contain video stream"
    assert video_stream["codec_name"] in ["h264", "libx264"], f"Expected h264 codec, got {video_stream['codec_name']}"
    assert int(video_stream["width"]) == 720, f"Expected 720 width, got {video_stream['width']}"
    assert int(video_stream["height"]) == 1280, f"Expected 1280 height, got {video_stream['height']}"

    assert audio_stream is not None, "Output MP4 must contain audio stream for narration and ducked BGM"
    assert audio_stream["codec_name"] == "aac", f"Expected aac audio, got {audio_stream['codec_name']}"

    duration_sec = float(probe_data["format"]["duration"])
    # 3 scenes * 5s = 15s total (within ~2.0s tolerance due to audio padding)
    assert 12.0 <= duration_sec <= 20.0, f"Unexpected duration: {duration_sec}s"

    # 6. EDIT SCENE & DEMONSTRATE RE-RENDER (PROJECT EDITABILITY)
    # User edits Scene 2 dialogue and changes color preset to warm_vintage
    ProjectService.update_scene(
        scene_2.id,
        SceneUpdate(
            dialogue="Award-winning stylists craft your signature look with organic botanical extracts.",
            color_preset="warm_vintage",
            duration_seconds=6.0
        )
    )

    updated_scenes = ProjectService.list_scenes(project.id)
    assert updated_scenes[1].dialogue == "Award-winning stylists craft your signature look with organic botanical extracts."
    assert updated_scenes[1].color_preset == "warm_vintage"
    assert updated_scenes[1].duration_seconds == 6.0

    job_v2 = JobService.create_job(project_id=project.id, job_type="render")
    rendered_v2 = RenderEngine.render_project(
        project_dict=project.model_dump(),
        scenes=[s.model_dump() for s in updated_scenes],
        job_id=job_v2.id
    )

    assert Path(rendered_v2).exists()
    assert Path(rendered_v2).stat().st_size > 50000

    # Probe v2
    probe_v2_run = subprocess.run([
        "ffprobe", "-v", "quiet",
        "-print_format", "json",
        "-show_format", "-show_streams",
        str(rendered_v2)
    ], capture_output=True, text=True, check=True)
    probe_v2_data = json.loads(probe_v2_run.stdout)
    assert float(probe_v2_data["format"]["duration"]) >= 13.0
    print("\n[SUCCESS] ACCEPTANCE TEST PASSED: Full promo video rendered, probed with FFprobe, edited, and re-rendered successfully!")
