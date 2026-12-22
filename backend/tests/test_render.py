import pytest
import subprocess
from pathlib import Path
from backend.engines.video_engine import VideoEngine
from backend.engines.render_engine import RenderEngine

def test_ffmpeg_detection():
    assert RenderEngine.is_ffmpeg_installed() is True

def test_synthetic_slide_generation(tmp_path):
    out_img = tmp_path / "slide.png"
    result = VideoEngine.generate_synthetic_slide(
        output_image_path=str(out_img),
        title="Test Slide Title",
        subtitle="Exploring the frontiers of technology",
        scene_num=1,
        width=720,
        height=1280
    )
    assert Path(result).exists()
    assert Path(result).stat().st_size > 1000

def test_scene_clip_render_and_ffprobe(tmp_path):
    # 1. Generate slide
    slide_path = tmp_path / "clip_slide.png"
    VideoEngine.generate_synthetic_slide(
        output_image_path=str(slide_path),
        title="Probe Test",
        subtitle="Validating MP4 stream",
        scene_num=1,
        width=720,
        height=1280
    )

    # 2. Render 2-second short clip
    out_mp4 = tmp_path / "probe_clip.mp4"
    VideoEngine.create_scene_clip(
        image_path=str(slide_path),
        output_video_path=str(out_mp4),
        duration=2.0,
        camera_movement="static",
        width=720,
        height=1280,
        fps=24
    )
    assert out_mp4.exists()

    # 3. Validate with ffprobe
    cmd = [
        "ffprobe", "-v", "error",
        "-select_streams", "v:0",
        "-show_entries", "stream=width,height,codec_name",
        "-of", "csv=s=x:p=0",
        str(out_mp4)
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=10)
    assert res.returncode == 0
    # Expected: h264x720x1280
    probe_output = res.stdout.strip()
    assert "h264" in probe_output
    assert "720" in probe_output
    assert "1280" in probe_output
