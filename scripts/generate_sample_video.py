import os
import sys
from pathlib import Path

# Ensure root in sys.path
root_dir = Path(__file__).resolve().parent.parent
if str(root_dir) not in sys.path:
    sys.path.insert(0, str(root_dir))

from backend.database.db import init_db
from backend.services.project_service import ProjectService
from backend.services.job_service import JobService
from backend.engines.render_engine import RenderEngine
from backend.models.project import ProjectCreate
from backend.models.scene import SceneCreate

def generate_sample():
    init_db()
    output_dir = root_dir / "data" / "output"
    output_dir.mkdir(parents=True, exist_ok=True)
    sample_mp4 = output_dir / "sample_beauty_salon_promo_v2.mp4"

    print("[1/4] Creating Demonstration Project...")
    proj = ProjectService.create_project(
        ProjectCreate(
            title="Luxe Studio V2 Promo",
            topic="High-End Hair & Skincare Studio",
            language="en",
            duration=15,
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
    )

    print("[2/4] Adding Scenes...")
    ProjectService.create_scene(
        proj.id,
        SceneCreate(
            scene_number=1,
            duration_seconds=4.0,
            dialogue="Transform your appearance with premier salon care.",
            visual_prompt="Luxury salon interior with ambient warm lighting",
            camera_movement="slow_zoom",
            transition="fade",
            color_preset="cinematic_teal_orange",
            crop_mode="cover"
        )
    )
    ProjectService.create_scene(
        proj.id,
        SceneCreate(
            scene_number=2,
            duration_seconds=5.0,
            dialogue="Tailored hair styling, organic treatments, and relaxing spa sessions.",
            visual_prompt="Close up styling with premium organic botanicals",
            camera_movement="pan_left",
            transition="dissolve",
            color_preset="warm_vintage",
            crop_mode="cover"
        )
    )
    ProjectService.create_scene(
        proj.id,
        SceneCreate(
            scene_number=3,
            duration_seconds=5.0,
            dialogue="Claim your 25 percent introductory offer now. Link in bio!",
            visual_prompt="Bold call to action card with VIP booking badge",
            camera_movement="static",
            transition="fade",
            color_preset="none",
            crop_mode="cover"
        )
    )

    scenes = ProjectService.list_scenes(proj.id)
    job = JobService.create_job(project_id=proj.id, job_type="render")

    print("[3/4] Rendering Full H.264/AAC MP4 with Subtitles and Ducked BGM...")
    rendered_path = RenderEngine.render_project(
        project_dict=proj.model_dump(),
        scenes=[s.model_dump() for s in scenes],
        job_id=job.id
    )

    # Copy to permanent sample location
    import shutil
    shutil.copy2(rendered_path, sample_mp4)
    print(f"[4/4] Demonstration MP4 generated successfully at: {sample_mp4}")
    print(f"File size: {sample_mp4.stat().st_size} bytes")

if __name__ == "__main__":
    generate_sample()
