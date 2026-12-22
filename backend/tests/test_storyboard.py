import pytest
from backend.engines.script_engine import ScriptEngine
from backend.engines.storyboard_engine import StoryboardEngine
from backend.engines.subtitle_engine import SubtitleEngine

def test_script_generation_offline():
    # English test
    res_en = ScriptEngine.generate_offline_script(
        topic="Quantum Computing",
        language="en",
        style="Cinematic",
        scene_count=4
    )
    assert res_en["mode"] == "template_offline"
    assert "Quantum Computing" in res_en["hook"]
    assert len(res_en["scenes"]) == 4

    # Hindi test
    res_hi = ScriptEngine.generate_offline_script(
        topic="ब्लैक होल",
        language="hi",
        style="Cinematic",
        scene_count=3
    )
    assert res_hi["mode"] == "template_offline"
    assert "ब्लैक होल" in res_hi["hook"]
    assert len(res_hi["scenes"]) == 3

def test_storyboard_normalization():
    raw_scenes = [
        {"scene_number": 1, "dialogue": "Hook line", "visual_prompt": "Intro scene"},
        {"scene_number": 2, "dialogue": "Middle line", "visual_prompt": "Middle scene"},
        {"scene_number": 3, "dialogue": "CTA line", "visual_prompt": "Ending scene"}
    ]
    board = StoryboardEngine.create_storyboard(raw_scenes, total_duration=15)
    assert len(board) == 3
    total = sum(s["duration_seconds"] for s in board)
    assert round(total) == 15
    assert board[0]["camera_movement"] == "slow_zoom"

def test_subtitle_engine_srt(tmp_path):
    scenes = [
        {"subtitle": "Hello world", "duration_seconds": 3.0},
        {"subtitle": "Second scene subtitle", "duration_seconds": 4.0}
    ]
    srt_path = tmp_path / "test.srt"
    res = SubtitleEngine.generate_srt(scenes, str(srt_path))
    assert srt_path.exists()
    content = srt_path.read_text(encoding="utf-8")
    assert "00:00:00,000 --> 00:00:03,000" in content
    assert "Hello world" in content
    assert "Second scene subtitle" in content
