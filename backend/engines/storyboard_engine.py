import math
from typing import List, Dict, Any

VALID_CAMERA_MOVEMENTS = {"subtle_push", "slow_zoom", "zoom_out", "pan_left", "pan_right", "static"}
VALID_TRANSITIONS = {"fade", "dissolve", "wipe", "slide", "none"}

class StoryboardEngine:
    @staticmethod
    def create_storyboard(
        raw_scenes: List[Dict[str, Any]],
        total_duration: int = 30
    ) -> List[Dict[str, Any]]:
        """
        Converts raw scene drafts into structured scenes with normalized duration.
        """
        if not raw_scenes:
            raw_scenes = [{"scene_number": 1, "dialogue": "Welcome to AI Shorts Studio.", "visual_prompt": "Cinematic intro"}]

        count = len(raw_scenes)
        # Evenly distribute duration
        base_dur = round(total_duration / count, 1)
        durations = [base_dur] * count
        # Adjust remainder on last scene
        diff = round(total_duration - sum(durations), 1)
        durations[-1] = max(1.0, round(durations[-1] + diff, 1))

        structured_scenes = []
        for i, s in enumerate(raw_scenes):
            cam = s.get("camera_movement", "slow_zoom")
            if cam not in VALID_CAMERA_MOVEMENTS:
                cam = "slow_zoom"

            trans = s.get("transition", "fade")
            if trans not in VALID_TRANSITIONS:
                trans = "fade"

            dialogue = str(s.get("dialogue", "")).strip()
            subtitle = str(s.get("subtitle") or dialogue).strip()

            structured_scenes.append({
                "scene_number": i + 1,
                "duration_seconds": durations[i],
                "dialogue": dialogue,
                "visual_prompt": str(s.get("visual_prompt", f"Scene {i+1} visual depiction")).strip(),
                "camera_movement": cam,
                "transition": trans,
                "subtitle": subtitle,
                "media_path": str(s.get("media_path", "")).strip()
            })

        return structured_scenes
