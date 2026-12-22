import pytest
import subprocess
from pathlib import Path
from backend.services.generation_service import GenerationService
from backend.services.project_service import ProjectService
from backend.services.job_service import JobService
from backend.engines.render_engine import RenderEngine

def test_full_project_generation_and_render():
    # 1. Generate full project via wizard
    result = GenerationService.generate_full_project(
        topic="Future of Space Travel",
        language="en",
        duration=6,  # short 6 second test for fast execution
        aspect_ratio="9:16",
        resolution="720x1280",
        style="Cinematic",
        scene_count=2,
        has_subtitles=True,
        has_bgm=False,
        use_ollama=False
    )

    project = result["project"]
    scenes = result["scenes"]
    assert len(scenes) >= 2
    assert project.id is not None

    # 2. Render synchronous test execution
    job = JobService.create_job(project_id=project.id, job_type="render")
    scenes_dict = [s.model_dump() for s in scenes]

    output_path = RenderEngine.render_project(
        project_dict=project.model_dump(),
        scenes=scenes_dict,
        job_id=job.id
    )

    assert Path(output_path).exists()
    assert Path(output_path).stat().st_size > 10000

    # 3. Probe with ffprobe
    cmd = [
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration,format_name",
        "-of", "csv=p=0",
        str(output_path)
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=10)
    assert res.returncode == 0
    assert "mov,mp4,m4a" in res.stdout

    # Clean up project
    ProjectService.delete_project(project.id)
