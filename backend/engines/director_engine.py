import re
import logging
from typing import Dict, Any, List, Optional
from backend.engines.script_engine import ScriptEngine
from backend.engines.storyboard_engine import StoryboardEngine
from backend.engines.voice_engine import VoiceEngine
from backend.engines.templates_engine import TemplatesEngine
from backend.engines.models_catalog import get_voice_model, get_matched_graphics_for_voice
from backend.services.project_service import ProjectService
from backend.models.project import ProjectCreate
from backend.models.scene import SceneCreate

logger = logging.getLogger("director_engine")

class DirectorEngine:
    """
    Production Director Orchestrator for AI Shorts Studio V2.
    Interprets natural language prompts into a comprehensive multi-stage production plan:
    Script -> Storyboard -> Media Selection -> TTS -> Captions -> Motion -> Audio Mix -> Render.
    """

    @classmethod
    def analyze_prompt(cls, user_prompt: str) -> Dict[str, Any]:
        """
        Parses user intent from prompt:
        - Detects language (Hindi vs English)
        - Detects duration (15s, 30s, 60s)
        - Detects niche / category (Beauty salon, Product ad, Motivation, Educational, Business)
        - Detects visual style & color preset
        """
        prompt_lower = user_prompt.lower()

        # Language detection
        is_hindi = bool(re.search(r'[\u0900-\u097F]', user_prompt)) or "hindi" in prompt_lower or "हिंदी" in prompt_lower
        language = "hi" if is_hindi else "en"

        # Duration detection
        duration = 30
        dur_match = re.search(r'(\d+)\s*(?:second|sec|s)', prompt_lower)
        if dur_match:
            duration = int(dur_match.group(1))
            duration = max(10, min(60, duration))

        # Category & Template matching
        matched_template = None
        if "salon" in prompt_lower or "beauty" in prompt_lower or "spa" in prompt_lower or "hair" in prompt_lower:
            matched_template = "beauty_salon"
            style = "Cinematic"
            color_preset = "warm_vintage"
            subtitle_style = "classic_cinema"
            bgm = "ambient_cinematic.wav"
        elif "product" in prompt_lower or "ad" in prompt_lower or "ecommerce" in prompt_lower or "shop" in prompt_lower:
            matched_template = "product_advertisement"
            style = "Tech Story"
            color_preset = "cinematic_teal_orange"
            subtitle_style = "social_bold"
            bgm = "upbeat_corporate.wav"
        elif "fact" in prompt_lower or "educat" in prompt_lower or "science" in prompt_lower or "space" in prompt_lower:
            matched_template = "educational_shorts"
            style = "Educational"
            color_preset = "cyberpunk_neon"
            subtitle_style = "neon_highlight"
            bgm = "ambient_cinematic.wav"
        elif "motivat" in prompt_lower or "discipline" in prompt_lower or "inspire" in prompt_lower or "quote" in prompt_lower:
            matched_template = "motivational_video"
            style = "Motivational"
            color_preset = "moody_monochrome"
            subtitle_style = "social_bold"
            bgm = "ambient_cinematic.wav"
        elif "business" in prompt_lower or "agency" in prompt_lower or "corporate" in prompt_lower:
            matched_template = "business_introduction"
            style = "Cinematic"
            color_preset = "none"
            subtitle_style = "boxed_minimal"
            bgm = "upbeat_corporate.wav"
        else:
            style = "Cinematic"
            color_preset = "natural_realism"
            subtitle_style = "boxed_minimal"
            bgm = "ambient_cinematic.wav"

        aspect_ratio = "16:9" if "16:9" in prompt_lower or "landscape" in prompt_lower or "horizontal" in prompt_lower else "9:16"

        return {
            "raw_prompt": user_prompt,
            "detected_language": language,
            "duration": duration,
            "aspect_ratio": aspect_ratio,
            "style": style,
            "color_preset": color_preset,
            "subtitle_style": subtitle_style,
            "bgm_track": bgm,
            "matched_template": matched_template
        }

    @classmethod
    def create_directed_project(
        cls,
        user_prompt: str,
        use_ollama: bool = False,
        duration: Optional[int] = None,
        language: Optional[str] = None,
        aspect_ratio: Optional[str] = None,
        style: Optional[str] = None,
        narrator_voice: Optional[str] = None,
        speech_rate: float = 1.0,
        speech_pitch: float = 1.0,
        subtitle_style: Optional[str] = None,
        color_preset: Optional[str] = None,
        bgm_track: Optional[str] = None,
        variation_seed: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        Executes the Director pipeline to create an editable project with full staging.
        Honors explicit user overrides for duration, language, aspect_ratio, style, and voice.
        """
        analysis = cls.analyze_prompt(user_prompt)

        final_language = language if language in {"en", "hi"} else analysis["detected_language"]
        final_duration = max(10, min(90, int(duration))) if duration else analysis["duration"]
        final_aspect = aspect_ratio if aspect_ratio in {"9:16", "16:9"} else analysis["aspect_ratio"]
        final_style = style or analysis["style"]

        # Auto-match graphics settings from chosen Voice Model (Male / Female / Male Child / Female Child)
        vm = get_voice_model(narrator_voice or "")
        matched_gm = get_matched_graphics_for_voice(narrator_voice or "") if vm else None

        final_subtitle_style = subtitle_style or (matched_gm["subtitle_style"] if matched_gm else analysis["subtitle_style"])
        final_color_preset = color_preset if color_preset is not None else (matched_gm["color_preset"] if matched_gm else analysis["color_preset"])
        final_bgm = bgm_track or analysis["bgm_track"]
        final_camera = matched_gm["camera_movement"] if matched_gm else "subtle_push"
        final_transition = matched_gm["transition"] if matched_gm else "fade"

        analysis.update({
            "detected_language": final_language,
            "duration": final_duration,
            "aspect_ratio": final_aspect,
            "style": final_style,
            "subtitle_style": final_subtitle_style,
            "color_preset": final_color_preset,
            "bgm_track": final_bgm
        })

        # Step 1 & 2: Generate or pull script scenes
        if analysis["matched_template"] and final_language == "en" and not use_ollama and variation_seed is None:
            template = TemplatesEngine.get_template(analysis["matched_template"])
            scenes_draft = template["scenes"]
            title = f"{template['name']} ({final_duration}s)"
        else:
            if use_ollama:
                script_res = ScriptEngine.generate_script_with_ollama(
                    topic=user_prompt,
                    language=final_language,
                    style=final_style,
                    scene_count=4
                )
            else:
                script_res = ScriptEngine.generate_offline_script(
                    topic=user_prompt,
                    language=final_language,
                    style=final_style,
                    scene_count=4,
                    variation_seed=variation_seed
                )
            scenes_draft = script_res.get("scenes", [])
            title = f"{user_prompt[:40]} ({final_style})"

        # Normalize duration across scenes
        storyboard = StoryboardEngine.create_storyboard(scenes_draft, total_duration=final_duration)

        # Detect TTS voices & compatibility
        voices = VoiceEngine.get_installed_voices()
        if narrator_voice and narrator_voice != "default":
            voice_id = narrator_voice
        else:
            voice_id = voices[0]["id"] if voices else "default"
        hindi_supported = VoiceEngine.has_hindi_support()

        voice_warning = ""
        if final_language == "hi" and not hindi_supported:
            voice_warning = "Note: No native Hindi TTS voice is available. Upload custom Hindi narration audio per scene, add a custom voice, or install Windows Hindi pack / edge-tts."

        # Create persistent project
        project_data = ProjectCreate(
            title=title,
            topic=user_prompt,
            language=final_language,
            duration=final_duration,
            aspect_ratio=final_aspect,
            resolution="720x1280" if final_aspect == "9:16" else "1280x720",
            style=final_style,
            narrator_voice=voice_id,
            speech_rate=speech_rate,
            speech_pitch=speech_pitch,
            subtitle_style=final_subtitle_style,
            color_preset=final_color_preset,
            bgm_track=final_bgm,
            has_subtitles=True,
            has_bgm=True
        )

        project = ProjectService.create_project(project_data)

        # Create scenes with camera motions, color presets, and subtitles
        created_scenes = []
        for s in storyboard:
            scene_obj = ProjectService.create_scene(
                project_id=project.id,
                data=SceneCreate(
                    scene_number=s["scene_number"],
                    duration_seconds=s["duration_seconds"],
                    dialogue=s["dialogue"],
                    visual_prompt=s["visual_prompt"],
                    camera_movement=s.get("camera_movement") or final_camera,
                    transition=s.get("transition") or final_transition,
                    color_preset=final_color_preset,
                    crop_mode="cover",
                    subtitle=s.get("subtitle", s["dialogue"]),
                    media_path=s.get("media_path", "")
                )
            )
            created_scenes.append(scene_obj)

        return {
            "success": True,
            "project": project,
            "scenes": created_scenes,
            "director_plan": {
                "analysis": analysis,
                "voice_warning": voice_warning,
                "total_scenes": len(created_scenes),
                "audio_ducking_enabled": True,
                "aspect_ratio": final_aspect
            }
        }
