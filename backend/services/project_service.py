import uuid
from datetime import datetime, timezone
from typing import List, Optional, Dict, Any
from backend.database.db import get_db_connection
from backend.models.project import ProjectCreate, ProjectUpdate, ProjectResponse
from backend.models.scene import SceneCreate, SceneUpdate, SceneResponse

class ProjectService:
    @staticmethod
    def create_project(data: ProjectCreate) -> ProjectResponse:
        project_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()
        conn = get_db_connection()
        try:
            with conn:
                conn.execute(
                    """
                    INSERT INTO projects (
                        id, title, topic, language, duration, aspect_ratio,
                        resolution, style, narrator_voice, voice_provider,
                        speech_rate, speech_pitch,
                        subtitle_style, color_preset, bgm_track,
                        has_subtitles, has_bgm, status, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        project_id, data.title, data.topic or "", data.language or "en",
                        data.duration or 30, data.aspect_ratio or "9:16",
                        data.resolution or "720x1280", data.style or "Cinematic",
                        data.narrator_voice or "default",
                        data.voice_provider or "auto",
                        data.speech_rate if data.speech_rate is not None else 1.0,
                        data.speech_pitch if data.speech_pitch is not None else 1.0,
                        data.subtitle_style or "social_bold",
                        data.color_preset or "none",
                        data.bgm_track or "ambient_cinematic.wav",
                        1 if data.has_subtitles else 0,
                        1 if data.has_bgm else 0,
                        "draft", now, now
                    )
                )
            return ProjectService.get_project(project_id)
        finally:
            conn.close()

    @staticmethod
    def list_projects() -> List[Dict[str, Any]]:
        conn = get_db_connection()
        try:
            rows = conn.execute(
                "SELECT * FROM projects ORDER BY updated_at DESC"
            ).fetchall()
            results = []
            for r in rows:
                p = dict(r)
                p["has_subtitles"] = bool(p.get("has_subtitles", 1))
                p["has_bgm"] = bool(p.get("has_bgm", 0))
                p["voice_provider"] = p.get("voice_provider") or "auto"
                p["speech_rate"] = float(p.get("speech_rate") or 1.0)
                p["speech_pitch"] = float(p.get("speech_pitch") or 1.0)
                p["subtitle_style"] = p.get("subtitle_style") or "social_bold"
                p["color_preset"] = p.get("color_preset") or "none"
                p["bgm_track"] = p.get("bgm_track") or "ambient_cinematic.wav"

                scene_count = conn.execute(
                    "SELECT COUNT(*) as count FROM scenes WHERE project_id = ?",
                    (p["id"],)
                ).fetchone()["count"]
                p["scene_count"] = scene_count
                results.append(p)
            return results
        finally:
            conn.close()

    @staticmethod
    def get_project(project_id: str) -> Optional[ProjectResponse]:
        conn = get_db_connection()
        try:
            row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
            if not row:
                return None
            p = dict(row)
            return ProjectResponse(
                id=p["id"],
                title=p["title"],
                topic=p.get("topic") or "",
                language=p.get("language") or "en",
                duration=p.get("duration") or 30,
                aspect_ratio=p.get("aspect_ratio") or "9:16",
                resolution=p.get("resolution") or "720x1280",
                style=p.get("style") or "Cinematic",
                narrator_voice=p.get("narrator_voice") or "default",
                voice_provider=p.get("voice_provider") or "auto",
                speech_rate=float(p.get("speech_rate") or 1.0),
                speech_pitch=float(p.get("speech_pitch") or 1.0),
                subtitle_style=p.get("subtitle_style") or "social_bold",
                color_preset=p.get("color_preset") or "none",
                bgm_track=p.get("bgm_track") or "ambient_cinematic.wav",
                has_subtitles=bool(p.get("has_subtitles", 1)),
                has_bgm=bool(p.get("has_bgm", 0)),
                status=p.get("status") or "draft",
                created_at=str(p["created_at"]),
                updated_at=str(p["updated_at"])
            )
        finally:
            conn.close()

    @staticmethod
    def update_project(project_id: str, data: ProjectUpdate) -> Optional[ProjectResponse]:
        fields = []
        values = []
        dump = data.model_dump(exclude_unset=True) if hasattr(data, "model_dump") else data.dict(exclude_unset=True)
        for key, value in dump.items():
            if key in ["has_subtitles", "has_bgm"]:
                value = 1 if value else 0
            fields.append(f"{key} = ?")
            values.append(value)

        if not fields:
            return ProjectService.get_project(project_id)

        now = datetime.now(timezone.utc).isoformat()
        fields.append("updated_at = ?")
        values.append(now)
        values.append(project_id)

        conn = get_db_connection()
        try:
            with conn:
                conn.execute(
                    f"UPDATE projects SET {', '.join(fields)} WHERE id = ?",
                    values
                )
            return ProjectService.get_project(project_id)
        finally:
            conn.close()

    @staticmethod
    def delete_project(project_id: str) -> bool:
        conn = get_db_connection()
        try:
            with conn:
                conn.execute("DELETE FROM scenes WHERE project_id = ?", (project_id,))
                cursor = conn.execute("DELETE FROM projects WHERE id = ?", (project_id,))
                return cursor.rowcount > 0
        finally:
            conn.close()

    # --- Scene Operations ---
    @staticmethod
    def list_scenes(project_id: str) -> List[SceneResponse]:
        conn = get_db_connection()
        try:
            rows = conn.execute(
                "SELECT * FROM scenes WHERE project_id = ? ORDER BY scene_number ASC",
                (project_id,)
            ).fetchall()
            return [
                SceneResponse(
                    id=d["id"],
                    project_id=d["project_id"],
                    scene_number=d["scene_number"],
                    duration_seconds=float(d["duration_seconds"]),
                    dialogue=d.get("dialogue") or "",
                    visual_prompt=d.get("visual_prompt") or "",
                    camera_movement=d.get("camera_movement") or "slow_zoom",
                    transition=d.get("transition") or "fade",
                    color_preset=d.get("color_preset") or "none",
                    crop_mode=d.get("crop_mode") or "cover",
                    subtitle=d.get("subtitle") or d.get("dialogue") or "",
                    media_path=d.get("media_path") or "",
                    custom_audio_path=d.get("custom_audio_path") or "",
                    generated_audio_path=d.get("generated_audio_path") or "",
                    generated_video_path=d.get("generated_video_path") or "",
                    created_at=str(d["created_at"])
                )
                for d in [dict(r) for r in rows]
            ]
        finally:
            conn.close()

    @staticmethod
    def create_scene(project_id: str, data: SceneCreate) -> SceneResponse:
        scene_id = str(uuid.uuid4())
        conn = get_db_connection()
        try:
            with conn:
                conn.execute(
                    """
                    INSERT INTO scenes (
                        id, project_id, scene_number, duration_seconds,
                        dialogue, visual_prompt, camera_movement, transition,
                        color_preset, crop_mode,
                        subtitle, media_path, custom_audio_path, generated_audio_path, generated_video_path
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', '')
                    """,
                    (
                        scene_id, project_id, data.scene_number, data.duration_seconds,
                        data.dialogue, data.visual_prompt, data.camera_movement,
                        data.transition, data.color_preset or "none", data.crop_mode or "cover",
                        data.subtitle or data.dialogue, data.media_path or "",
                        data.custom_audio_path or ""
                    )
                )
            return ProjectService.get_scene(scene_id)
        finally:
            conn.close()

    @staticmethod
    def get_scene(scene_id: str) -> Optional[SceneResponse]:
        conn = get_db_connection()
        try:
            row = conn.execute("SELECT * FROM scenes WHERE id = ?", (scene_id,)).fetchone()
            if not row:
                return None
            d = dict(row)
            return SceneResponse(
                id=d["id"],
                project_id=d["project_id"],
                scene_number=d["scene_number"],
                duration_seconds=float(d["duration_seconds"]),
                dialogue=d.get("dialogue") or "",
                visual_prompt=d.get("visual_prompt") or "",
                camera_movement=d.get("camera_movement") or "slow_zoom",
                transition=d.get("transition") or "fade",
                color_preset=d.get("color_preset") or "none",
                crop_mode=d.get("crop_mode") or "cover",
                subtitle=d.get("subtitle") or d.get("dialogue") or "",
                media_path=d.get("media_path") or "",
                custom_audio_path=d.get("custom_audio_path") or "",
                generated_audio_path=d.get("generated_audio_path") or "",
                generated_video_path=d.get("generated_video_path") or "",
                created_at=str(d["created_at"])
            )
        finally:
            conn.close()

    @staticmethod
    def update_scene(scene_id: str, data: SceneUpdate) -> Optional[SceneResponse]:
        fields = []
        values = []
        dump = data.model_dump(exclude_unset=True) if hasattr(data, "model_dump") else data.dict(exclude_unset=True)
        for key, value in dump.items():
            fields.append(f"{key} = ?")
            values.append(value)

        if not fields:
            return ProjectService.get_scene(scene_id)

        values.append(scene_id)
        conn = get_db_connection()
        try:
            with conn:
                conn.execute(
                    f"UPDATE scenes SET {', '.join(fields)} WHERE id = ?",
                    values
                )
            return ProjectService.get_scene(scene_id)
        finally:
            conn.close()

    @staticmethod
    def reorder_scenes(project_id: str, scene_ids: List[str]) -> List[SceneResponse]:
        """Reorders scenes for a project by setting scene_number according to scene_ids order."""
        conn = get_db_connection()
        try:
            with conn:
                for idx, scene_id in enumerate(scene_ids):
                    conn.execute(
                        "UPDATE scenes SET scene_number = ? WHERE id = ? AND project_id = ?",
                        (idx + 1, scene_id, project_id)
                    )
            return ProjectService.list_scenes(project_id)
        finally:
            conn.close()

    @staticmethod
    def delete_scene(scene_id: str) -> bool:
        conn = get_db_connection()
        try:
            with conn:
                cursor = conn.execute("DELETE FROM scenes WHERE id = ?", (scene_id,))
                return cursor.rowcount > 0
        finally:
            conn.close()
