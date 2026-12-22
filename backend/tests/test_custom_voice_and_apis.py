import subprocess
from pathlib import Path
from fastapi.testclient import TestClient

from backend.main import app
from backend.services.project_service import ProjectService
from backend.services.job_service import JobService
from backend.engines.voice_engine import CustomVoiceService
from backend.engines.video_engine import VideoEngine
from backend.engines.render_engine import RenderEngine
from backend.database.db import get_db_connection

client = TestClient(app)


def _make_tone_wav(path: Path, duration: float = 1.5) -> Path:
    subprocess.run(
        [
            "ffmpeg", "-y", "-f", "lavfi",
            "-i", f"sine=frequency=440:duration={duration}",
            "-ar", "44100", "-ac", "1", "-c:a", "pcm_s16le",
            str(path)
        ],
        capture_output=True,
        check=True
    )
    return path


def test_api_contracts_media_audio_templates_director_wizard():
    # Media library contract
    r = client.get("/api/media/library")
    assert r.status_code == 200
    assert "media" in r.json()
    assert isinstance(r.json()["media"], list)

    # Audio tracks contract
    r = client.get("/api/media/audio-tracks")
    assert r.status_code == 200
    assert "tracks" in r.json()
    assert len(r.json()["tracks"]) >= 1

    # Templates contract includes duration & scenes
    r = client.get("/api/generation/templates")
    assert r.status_code == 200
    templates = r.json()["templates"]
    assert len(templates) == 8
    assert "scenes" in templates[0] and len(templates[0]["scenes"]) >= 1
    assert "duration" in templates[0] and templates[0]["duration"] > 0

    # Instantiate template with custom title
    r = client.post(
        f"/api/generation/templates/{templates[0]['id']}/instantiate",
        json={"custom_title": "My Custom Promo Title"}
    )
    assert r.status_code == 200
    tmpl_proj = r.json()["project"]
    assert tmpl_proj["title"] == "My Custom Promo Title"
    ProjectService.delete_project(tmpl_proj["id"])

    # Director respects explicit duration & language
    r = client.post(
        "/api/generation/director",
        json={"prompt": "Create a product launch video", "duration": 20, "language": "hi"}
    )
    assert r.status_code == 200
    dir_proj = r.json()["project"]
    assert dir_proj["duration"] == 20
    assert dir_proj["language"] == "hi"
    ProjectService.delete_project(dir_proj["id"])

    # Wizard forwards subtitle_style, color_preset, speech_rate, speech_pitch
    r = client.post(
        "/api/generation/wizard",
        json={
            "topic": "AI Video Automation",
            "duration": 20,
            "speech_rate": 1.15,
            "speech_pitch": 0.9,
            "subtitle_style": "neon_highlight",
            "color_preset": "moody_monochrome",
            "bgm_track": "upbeat_corporate.wav",
            "has_bgm": True,
        }
    )
    assert r.status_code == 200
    wiz_proj = r.json()["project"]
    assert wiz_proj["subtitle_style"] == "neon_highlight"
    assert wiz_proj["color_preset"] == "moody_monochrome"
    assert abs(wiz_proj["speech_rate"] - 1.15) < 0.01
    assert abs(wiz_proj["speech_pitch"] - 0.9) < 0.01
    assert wiz_proj["bgm_track"] == "upbeat_corporate.wav"
    ProjectService.delete_project(wiz_proj["id"])


def test_custom_voice_preset_upload_and_scene_audio_render(tmp_path):
    # 1. Create custom voice preset
    r = client.post(
        "/api/voices/custom",
        json={
            "name": "Deep Narrator Test",
            "provider": "preset",
            "base_voice_id": "default",
            "language": "en",
            "rate": 1.05,
            "pitch": 0.9,
            "volume": 95,
        }
    )
    assert r.status_code == 200
    preset = r.json()
    assert preset["id"].startswith("custom:")

    # Preview custom preset
    prev = client.post(
        "/api/voices/preview",
        json={"voice_id": preset["id"], "text": "Testing custom voice preset.", "rate": 1.0, "pitch": 1.0}
    )
    assert prev.status_code == 200
    assert prev.headers["content-type"] == "audio/wav"
    assert len(prev.content) > 1000

    # 2. Upload custom voice recording sample
    sample_wav = _make_tone_wav(tmp_path / "sample.wav", duration=1.2)
    with open(sample_wav, "rb") as f:
        up = client.post(
            "/api/voices/custom/upload",
            files={"file": ("sample.wav", f, "audio/wav")},
            data={"name": "Recorded Voice Test", "language": "hi", "pitch": "1.0", "rate": "1.0"}
        )
    assert up.status_code == 200
    rec_voice = up.json()
    assert rec_voice["provider"] == "recording"

    # Fetch sample stream
    sr = client.get(rec_voice["sample_url"])
    assert sr.status_code == 200
    assert len(sr.content) > 1000

    # 3. Attach custom narration directly to a scene and render
    proj = client.post(
        "/api/projects",
        json={"title": "Custom Audio Scene Test", "duration": 6, "has_subtitles": True, "has_bgm": False}
    ).json()
    sc = client.post(
        f"/api/projects/{proj['id']}/scenes",
        json={
            "scene_number": 1,
            "duration_seconds": 2.0,
            "dialogue": "Custom recorded narration synced!",
            "camera_movement": "slow_zoom",
            "transition": "wipe",
            "crop_mode": "contain",
            "color_preset": "warm_vintage",
        }
    ).json()

    with open(sample_wav, "rb") as f:
        sa = client.post(
            f"/api/voices/scene-audio/{sc['id']}",
            files={"file": ("narration.wav", f, "audio/wav")},
            data={"sync_duration": "true"}
        )
    assert sa.status_code == 200
    updated_scene = sa.json()["scene"]
    assert updated_scene["custom_audio_path"] != ""

    job = JobService.create_job(proj["id"], "render")
    out_mp4 = RenderEngine.render_project(
        project_dict=proj,
        scenes=[updated_scene],
        job_id=job.id
    )
    assert Path(out_mp4).exists()
    assert Path(out_mp4).stat().st_size > 10000

    # Cleanup
    assert client.delete(f"/api/voices/scene-audio/{sc['id']}").status_code == 200
    assert client.delete(f"/api/voices/custom/{preset['raw_id']}").status_code == 200
    assert client.delete(f"/api/voices/custom/{rec_voice['raw_id']}").status_code == 200
    ProjectService.delete_project(proj["id"])


def test_video_engine_crop_modes_and_transitions(tmp_path):
    slide = tmp_path / "slide.png"
    VideoEngine.generate_synthetic_slide(
        str(slide),
        title="Testing Crisp TrueType Slide With Long Wrapping Title",
        subtitle="Sub",
        scene_num=1,
        width=720,
        height=1280
    )
    assert slide.exists()

    for crop_mode, trans in [("contain", "wipe"), ("stretch", "slide")]:
        out = tmp_path / f"clip_{crop_mode}_{trans}.mp4"
        VideoEngine.create_scene_clip(
            media_path=str(slide),
            output_video_path=str(out),
            duration=1.5,
            camera_movement="static",
            transition=trans,
            crop_mode=crop_mode,
            width=720,
            height=1280
        )
        assert out.exists() and out.stat().st_size > 5000


def test_bulk_batch_persistence_and_cancel():
    # Verify both `prompts` and `items` persist in SQLite and cancel works
    r = client.post(
        "/api/generation/bulk",
        json={"prompts": ["Test Batch Item One", "Test Batch Item Two"], "duration": 15, "style": "Educational"}
    )
    assert r.status_code == 200
    batch = r.json()
    bid = batch["batch_id"]
    assert batch["total_items"] == 2
    assert batch["total_jobs"] == 2

    # Cancel immediately
    c = client.post(f"/api/generation/bulk/{bid}/cancel")
    assert c.status_code == 200

    # Verify it appears in persistent list
    lst = client.get("/api/generation/bulk")
    assert lst.status_code == 200
    assert any(b["batch_id"] == bid for b in lst.json()["batches"])

    # Clean up test batch + any project created before cancel took effect
    conn = get_db_connection()
    try:
        items = conn.execute("SELECT project_id FROM bulk_batch_items WHERE batch_id = ?", (bid,)).fetchall()
        for row in items:
            if row["project_id"]:
                ProjectService.delete_project(row["project_id"])
        with conn:
            conn.execute("DELETE FROM bulk_batches WHERE id = ?", (bid,))
    finally:
        conn.close()


def test_identity_lock_prompt_and_realism_render(tmp_path):
    r = client.post(
        "/api/generation/identity-prompt",
        json={
            "prompt": "Person smiling naturally in a bright living room",
            "motion_strength": "subtle",
            "has_reference_image": True,
            "camera_movement": "subtle_push",
        }
    )
    assert r.status_code == 200
    spec = r.json()
    assert spec["identity_lock"] is True
    assert "identical face structure" in spec["positive_prompt"]
    assert "face morphing" in spec["negative_prompt"]
    assert spec["i2v_parameters"]["motion_bucket_id"] <= 40
    assert spec["i2v_parameters"]["augmentation_level"] == 0.0

    # Verify subtle_push + natural_realism renders cleanly without distortion/crop errors
    slide = tmp_path / "portrait.png"
    VideoEngine.generate_synthetic_slide(str(slide), title="Portrait Test", subtitle="", scene_num=1, width=720, height=1280)
    out = tmp_path / "realistic_clip.mp4"
    VideoEngine.create_scene_clip(
        media_path=str(slide),
        output_video_path=str(out),
        duration=1.5,
        camera_movement="subtle_push",
        transition="fade",
        color_preset="natural_realism",
        crop_mode="cover",
        width=720,
        height=1280
    )
    assert out.exists() and out.stat().st_size > 5000
