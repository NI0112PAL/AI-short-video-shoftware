from typing import Dict, Any, List, Optional
from backend.models.project import ProjectCreate, ProjectUpdate, ProjectResponse
from backend.models.scene import SceneCreate
from backend.services.project_service import ProjectService
from backend.services.job_service import JobService
from backend.engines.script_engine import ScriptEngine
from backend.engines.storyboard_engine import StoryboardEngine
from backend.engines.render_engine import RenderEngine

class GenerationService:
    @classmethod
    def generate_full_project(
        cls,
        topic: str,
        language: str = "en",
        duration: int = 30,
        aspect_ratio: str = "9:16",
        resolution: str = "720x1280",
        style: str = "Cinematic",
        narrator_voice: str = "default",
        voice_provider: str = "auto",
        speech_rate: float = 1.0,
        speech_pitch: float = 1.0,
        subtitle_style: str = "social_bold",
        color_preset: str = "none",
        bgm_track: str = "ambient_cinematic.wav",
        scene_count: int = 4,
        has_subtitles: bool = True,
        has_bgm: bool = True,
        use_ollama: bool = False
    ) -> Dict[str, Any]:
        """
        Generates a complete project from a topic prompt:
        1. Generates script (Template mode or Ollama)
        2. Generates storyboard with normalized durations
        3. Saves Project and Scenes to SQLite
        """
        if use_ollama:
            script_data = ScriptEngine.generate_script_with_ollama(
                topic=topic,
                language=language,
                style=style,
                scene_count=scene_count
            )
        else:
            script_data = ScriptEngine.generate_offline_script(
                topic=topic,
                language=language,
                style=style,
                scene_count=scene_count
            )

        storyboard = StoryboardEngine.create_storyboard(
            raw_scenes=script_data.get("scenes", []),
            total_duration=duration
        )

        title = f"{topic[:40]} ({style})" if topic else f"Untitled {style} Short"
        project_data = ProjectCreate(
            title=title,
            topic=topic,
            language=language,
            duration=duration,
            aspect_ratio=aspect_ratio,
            resolution=resolution,
            style=style,
            narrator_voice=narrator_voice,
            voice_provider=voice_provider,
            speech_rate=speech_rate,
            speech_pitch=speech_pitch,
            subtitle_style=subtitle_style,
            color_preset=color_preset,
            bgm_track=bgm_track,
            has_subtitles=has_subtitles,
            has_bgm=has_bgm
        )

        project = ProjectService.create_project(project_data)

        created_scenes = []
        for s in storyboard:
            scene_obj = ProjectService.create_scene(
                project_id=project.id,
                data=SceneCreate(
                    scene_number=s["scene_number"],
                    duration_seconds=s["duration_seconds"],
                    dialogue=s["dialogue"],
                    visual_prompt=s["visual_prompt"],
                    camera_movement=s.get("camera_movement", "slow_zoom"),
                    transition=s.get("transition", "fade"),
                    color_preset=color_preset,
                    crop_mode="cover",
                    subtitle=s.get("subtitle", s["dialogue"]),
                    media_path=s.get("media_path", "")
                )
            )
            created_scenes.append(scene_obj)

        return {
            "project": project,
            "scenes": created_scenes,
            "script_info": script_data
        }

    @classmethod
    def start_render_pipeline(cls, project_id: str) -> Any:
        """Queues a render job in JobService and starts async execution."""
        project = ProjectService.get_project(project_id)
        if not project:
            raise ValueError(f"Project '{project_id}' not found.")

        scenes = ProjectService.list_scenes(project_id)
        if not scenes:
            raise ValueError(f"Project '{project_id}' has no scenes to render.")

        job = JobService.create_job(project_id=project_id, job_type="render")

        def run_render(job_id: str):
            try:
                scenes_dict = [
                    s.model_dump() if hasattr(s, "model_dump") else s.dict()
                    for s in scenes
                ]
                proj_dict = (
                    project.model_dump() if hasattr(project, "model_dump") else project.dict()
                )
                output_file = RenderEngine.render_project(
                    project_dict=proj_dict,
                    scenes=scenes_dict,
                    job_id=job_id
                )
                JobService.update_job(
                    job_id=job_id,
                    status="completed",
                    progress=100,
                    message="Render complete! Video ready for download.",
                    output_path=output_file
                )
                # Update project status to rendered
                ProjectService.update_project(project_id, ProjectUpdate(status="rendered"))
            except Exception as e:
                JobService.update_job(
                    job_id=job_id,
                    status="failed",
                    progress=0,
                    message="Render failed",
                    error_details=str(e)
                )

        JobService.enqueue_job(job.id, run_render)
        return job
