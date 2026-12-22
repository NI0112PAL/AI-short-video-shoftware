import os
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Dict, Any, List, Optional, Callable
import logging

from backend.config import OUTPUT_DIR, TEMP_DIR, ASSETS_DIR, CUSTOM_BGM_DIR, DEFAULT_RESOLUTION
from backend.engines.video_engine import VideoEngine
from backend.engines.voice_engine import VoiceEngine
from backend.engines.subtitle_engine import SubtitleEngine
from backend.engines.models_catalog import get_matched_graphics_for_voice
from backend.engines.voice_matcher import detect_voice_from_text
from backend.services.job_service import JobService

logger = logging.getLogger("render_engine")

class RenderEngine:
    @staticmethod
    def is_ffmpeg_installed() -> bool:
        """Checks if ffmpeg and ffprobe are in PATH."""
        return shutil.which("ffmpeg") is not None and shutil.which("ffprobe") is not None

    @classmethod
    def render_project(
        cls,
        project_dict: Dict[str, Any],
        scenes: List[Dict[str, Any]],
        job_id: str,
        progress_callback: Optional[Callable[[int, str], None]] = None
    ) -> str:
        """
        Executes end-to-end CPU video rendering pipeline using FFmpeg.
        Upgraded in V2 with:
        - Real user image and video ingestion
        - Aspect ratio conversion & smart cropping
        - Cinematic color grading presets
        - Dynamic social media subtitle presets
        - Background music mixing with ducking & normalization
        - H.264/AAC MP4 faststart export
        """
        if not cls.is_ffmpeg_installed():
            raise RuntimeError("FFmpeg is not installed or not found in system PATH.")

        if not scenes:
            raise ValueError("Cannot render a project with no scenes.")

        def update(pct: int, msg: str):
            if progress_callback:
                progress_callback(pct, msg)
            JobService.update_job(job_id, progress=pct, message=msg)

        project_id = project_dict["id"]
        aspect_ratio = project_dict.get("aspect_ratio", "9:16")
        resolution = project_dict.get("resolution", DEFAULT_RESOLUTION)
        voice_id = project_dict.get("narrator_voice") or ""
        voice_provider = project_dict.get("voice_provider") or "auto"
        speech_rate = float(project_dict.get("speech_rate", 1.0))
        speech_pitch = float(project_dict.get("speech_pitch", 1.0))
        has_subtitles = project_dict.get("has_subtitles", True)
        subtitle_style = project_dict.get("subtitle_style", "social_bold")
        color_preset = project_dict.get("color_preset", "none")
        has_bgm = project_dict.get("has_bgm", False)
        bgm_track = project_dict.get("bgm_track", "ambient_cinematic.wav")
        matched_gm = get_matched_graphics_for_voice(voice_id)
        graphics_model_id = project_dict.get("graphics_model") or (matched_gm["id"] if matched_gm else "natural_realism")

        width, height = VideoEngine.get_dimensions(aspect_ratio, resolution)
        project_temp_dir = TEMP_DIR / f"render_{job_id}"
        project_temp_dir.mkdir(parents=True, exist_ok=True)

        final_output_path = OUTPUT_DIR / f"{project_id}_{job_id[:8]}.mp4"
        exported_srt_path = OUTPUT_DIR / f"{project_id}_{job_id[:8]}.srt"

        try:
            update(10, "Synthesizing voice narration and audio tracks...")
            scene_clips = []
            timed_scenes = []
            total_project_duration = 0.0

            # Step 1: Render each scene's media and audio
            for i, scene in enumerate(scenes):
                idx = i + 1
                scene_dur = float(scene.get("duration_seconds", 5.0))
                dialogue = str(scene.get("dialogue", "")).strip()
                cam_movement = scene.get("camera_movement", "slow_zoom")
                transition = scene.get("transition", "fade")
                media_path = (scene.get("media_path") or "").strip()
                custom_audio_path = (scene.get("custom_audio_path") or "").strip()
                scene_color = (scene.get("color_preset") or "").strip()
                effective_color = scene_color if scene_color and scene_color != "none" else color_preset
                crop_mode = (scene.get("crop_mode") or "cover").strip()

                scene_prefix = project_temp_dir / f"scene_{idx:02d}"

                # 1A. Prepare visual background (real image, real video, or synthetic slide)
                if media_path and Path(media_path).exists():
                    visual_source = media_path
                else:
                    visual_source = str(scene_prefix) + "_slide.png"
                    title_text = scene.get("visual_prompt") or f"Scene {idx}"
                    VideoEngine.generate_synthetic_slide(
                        visual_source,
                        title=title_text,
                        subtitle=dialogue,
                        scene_num=idx,
                        width=width,
                        height=height,
                        palette_index=i,
                        graphics_model=graphics_model_id
                    )

                # 1B. Prepare narration audio (custom scene voiceover > auto-text voice > project voice)
                wav_path = str(scene_prefix) + "_narration.wav"
                spoken_dialogue = dialogue
                scene_voice_id = voice_id
                scene_rate = speech_rate
                scene_pitch = speech_pitch
                if voice_id == "auto_text" and dialogue:
                    match = detect_voice_from_text(dialogue)
                    scene_voice_id = match["voice_id"]
                    spoken_dialogue = match["spoken_text"]
                    scene_rate = 1.0  # voice model already carries calibrated rate/pitch
                    scene_pitch = 1.0

                if custom_audio_path and Path(custom_audio_path).exists():
                    try:
                        VoiceEngine.normalize_uploaded_audio_to_wav(
                            source_path=custom_audio_path,
                            dest_wav_path=wav_path,
                            rate=1.0,
                            pitch=1.0,
                            volume=100
                        )
                    except Exception as e:
                        logger.warning(f"Custom audio failed on scene {idx}, falling back to TTS: {e}")
                        if spoken_dialogue:
                            VoiceEngine.synthesize_to_wav(
                                text=spoken_dialogue,
                                output_wav_path=wav_path,
                                voice_id=scene_voice_id,
                                rate=scene_rate,
                                pitch=scene_pitch,
                                provider_name=voice_provider
                            )
                        else:
                            cls._generate_silence_wav(wav_path, scene_dur)
                elif spoken_dialogue:
                    try:
                        VoiceEngine.synthesize_to_wav(
                            text=spoken_dialogue,
                            output_wav_path=wav_path,
                            voice_id=scene_voice_id,
                            rate=scene_rate,
                            pitch=scene_pitch,
                            provider_name=voice_provider
                        )
                    except Exception as e:
                        logger.warning(f"Voice generation fallback on scene {idx}: {e}")
                        cls._generate_silence_wav(wav_path, scene_dur)
                else:
                    cls._generate_silence_wav(wav_path, scene_dur)

                # Adjust duration if narration is longer than planned
                actual_audio_dur = VoiceEngine.measure_audio_duration(wav_path) or scene_dur
                clip_dur = max(scene_dur, actual_audio_dur + 0.4)
                total_project_duration += clip_dur

                # Track exact rendered duration & stripped spoken subtitle text for sync!
                timed_scene = dict(scene)
                timed_scene["duration_seconds"] = clip_dur
                if voice_id == "auto_text" and spoken_dialogue:
                    timed_scene["subtitle"] = spoken_dialogue
                timed_scenes.append(timed_scene)

                # 1C. Render scene video clip (supporting images, videos, Ken Burns, crop_mode, color presets)
                raw_clip_path = str(scene_prefix) + "_raw.mp4"
                VideoEngine.create_scene_clip(
                    media_path=visual_source,
                    output_video_path=raw_clip_path,
                    duration=clip_dur,
                    camera_movement=cam_movement,
                    transition=transition,
                    color_preset=effective_color,
                    crop_mode=crop_mode,
                    width=width,
                    height=height
                )

                # 1D. Mux video and narration for this scene
                scene_final_clip = str(scene_prefix) + "_ready.mp4"
                cls._mux_video_and_audio(raw_clip_path, wav_path, scene_final_clip, clip_dur)
                scene_clips.append(scene_final_clip)

                progress_val = 15 + int((i + 1) / len(scenes) * 45)
                update(progress_val, f"Processed scene {idx} of {len(scenes)}...")

            # Step 2: Stitch all scenes
            update(65, "Assembling scene timeline and transitions...")
            concat_list_file = project_temp_dir / "concat_list.txt"
            with open(concat_list_file, "w", encoding="utf-8") as f:
                for clip in scene_clips:
                    safe_p = Path(clip).resolve().as_posix()
                    f.write(f"file '{safe_p}'\n")

            stitched_video = project_temp_dir / "stitched.mp4"
            concat_cmd = [
                "ffmpeg", "-y",
                "-f", "concat",
                "-safe", "0",
                "-i", str(concat_list_file),
                "-c", "copy",
                str(stitched_video)
            ]
            res = subprocess.run(concat_cmd, capture_output=True, text=True, timeout=120)
            if res.returncode != 0 or not stitched_video.exists():
                raise RuntimeError(f"Timeline concat failed: {res.stderr[:300]}")

            # Step 3: Background Music Mixing & Audio Ducking
            update(75, "Mixing audio, applying ducking and broadcast normalization...")
            audio_mixed_video = project_temp_dir / "audio_mixed.mp4"

            # Check for BGM track
            bgm_file = None
            if has_bgm:
                candidate_paths = [
                    Path(bgm_track),
                    CUSTOM_BGM_DIR / bgm_track,
                    ASSETS_DIR / "audio" / bgm_track,
                    ASSETS_DIR / "audio" / "ambient_cinematic.wav"
                ]
                for p in candidate_paths:
                    if p.exists() and p.is_file():
                        bgm_file = p
                        break

            if bgm_file:
                # Duck background music under narration with fade-in and fade-out
                fade_out_st = max(1.0, total_project_duration - 2.0)
                filter_complex = (
                    f"[1:a]aloop=loop=-1:size=2e+09,volume=0.14,afade=t=in:st=0:d=1.5,afade=t=out:st={fade_out_st:.2f}:d=2.0[bgm];"
                    f"[0:a][bgm]amix=inputs=2:duration=first:dropout_transition=2,dynaudnorm=p=0.9:m=10.0[aout]"
                )
                bgm_cmd = [
                    "ffmpeg", "-y",
                    "-i", str(stitched_video),
                    "-i", str(bgm_file),
                    "-filter_complex", filter_complex,
                    "-map", "0:v",
                    "-map", "[aout]",
                    "-c:v", "copy",
                    "-c:a", "aac",
                    "-b:a", "192k",
                    str(audio_mixed_video)
                ]
                res_bgm = subprocess.run(bgm_cmd, capture_output=True, text=True, timeout=120)
                if res_bgm.returncode == 0 and audio_mixed_video.exists():
                    current_video = audio_mixed_video
                else:
                    logger.warning(f"BGM mix failed ({res_bgm.stderr[:200]}), falling back to narration only.")
                    current_video = stitched_video
            else:
                # Normalize spoken narration
                norm_cmd = [
                    "ffmpeg", "-y",
                    "-i", str(stitched_video),
                    "-af", "dynaudnorm=p=0.9",
                    "-c:v", "copy",
                    "-c:a", "aac",
                    "-b:a", "128k",
                    str(audio_mixed_video)
                ]
                res_norm = subprocess.run(norm_cmd, capture_output=True, text=True, timeout=60)
                if res_norm.returncode == 0 and audio_mixed_video.exists():
                    current_video = audio_mixed_video
                else:
                    current_video = stitched_video

            # Step 4: Subtitles and Final Assembly
            update(85, "Generating viral social subtitles with safe-area margins...")
            ass_file = project_temp_dir / "captions.ass"
            srt_file = project_temp_dir / "captions.srt"

            SubtitleEngine.generate_ass(
                scenes=timed_scenes,
                output_ass_path=str(ass_file),
                style_preset=subtitle_style,
                position="bottom_safe",
                video_width=width,
                video_height=height
            )
            SubtitleEngine.generate_srt(scenes=timed_scenes, output_srt_path=str(srt_file))

            # Save exportable SRT alongside the output MP4
            try:
                shutil.copy2(srt_file, exported_srt_path)
            except Exception:
                pass

            final_cmd = ["ffmpeg", "-y", "-i", str(current_video)]

            if has_subtitles and ass_file.exists():
                safe_ass = ass_file.resolve().as_posix().replace(":", r"\:")
                final_cmd.extend([
                    "-vf", f"ass='{safe_ass}'",
                    "-c:v", "libx264",
                    "-preset", "veryfast",
                    "-crf", "23"
                ])
            else:
                final_cmd.extend(["-c:v", "copy"])

            final_cmd.extend([
                "-c:a", "aac",
                "-b:a", "192k",
                "-movflags", "+faststart",
                str(final_output_path)
            ])

            update(92, "Exporting faststart H.264 MP4 short...")
            res_final = subprocess.run(final_cmd, capture_output=True, text=True, timeout=180)
            if res_final.returncode != 0 or not final_output_path.exists():
                logger.warning(f"ASS filter fallback to copy: {res_final.stderr[:200]}")
                shutil.copy2(current_video, final_output_path)

            update(100, "Render completed successfully!")
            return str(final_output_path)

        finally:
            # Conservative cleanup of intermediate video frames to preserve 8GB PC disk and memory
            try:
                shutil.rmtree(project_temp_dir, ignore_errors=True)
            except Exception:
                pass

    @staticmethod
    def _generate_silence_wav(output_path: str, duration: float):
        cmd = [
            "ffmpeg", "-y",
            "-f", "lavfi",
            "-i", "anullsrc=r=44100:cl=mono",
            "-t", str(duration),
            "-c:a", "pcm_s16le",
            str(output_path)
        ]
        subprocess.run(cmd, capture_output=True, timeout=10)

    @staticmethod
    def _mux_video_and_audio(video_path: str, audio_path: str, output_path: str, duration: float):
        cmd = [
            "ffmpeg", "-y",
            "-i", str(video_path),
            "-i", str(audio_path),
            "-c:v", "copy",
            "-c:a", "aac",
            "-b:a", "192k",
            "-t", str(duration),
            "-shortest",
            str(output_path)
        ]
        subprocess.run(cmd, capture_output=True, timeout=30)
