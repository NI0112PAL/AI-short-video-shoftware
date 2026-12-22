import os
import shutil
import subprocess
from pathlib import Path
from typing import Dict, Any, Optional, Tuple, List
from PIL import Image, ImageDraw, ImageFont
import logging

from backend.engines.models_catalog import get_slide_palette_for_graphics

logger = logging.getLogger("video_engine")

COLOR_PRESETS: Dict[str, str] = {
    "none": "",
    "natural_realism": "eq=contrast=1.03:saturation=1.02:brightness=0.01,noise=alls=2:allf=t+u",
    "soft_daylight": "colorbalance=rs=0.03:gs=0.01:bs=-0.02,eq=contrast=1.04:saturation=1.03",
    "cinematic_teal_orange": "colorbalance=rs=0.12:gs=-0.04:bs=-0.1:rm=-0.06:gm=0.03:bm=0.12,eq=contrast=1.12:saturation=1.18",
    "moody_monochrome": "hue=s=0,eq=contrast=1.28:brightness=-0.04",
    "warm_vintage": "colorbalance=rs=0.14:gs=0.07:bs=-0.12,eq=contrast=1.08:saturation=1.12",
    "cyberpunk_neon": "eq=contrast=1.25:saturation=1.45,colorbalance=bs=0.18:rs=0.1:gs=-0.06",
    "dramatic_bleach": "eq=contrast=1.35:saturation=0.55:brightness=-0.02"
}

VIDEO_EXTENSIONS = {".mp4", ".mov", ".webm", ".avi", ".mkv", ".m4v"}
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".bmp"}

class VideoEngine:
    @staticmethod
    def get_dimensions(aspect_ratio: str, resolution: str) -> Tuple[int, int]:
        """Resolves width and height based on aspect ratio and preset."""
        if aspect_ratio == "16:9":
            if "1080" in resolution:
                return (1920, 1080)
            return (1280, 720)
        else:  # 9:16 vertical default for Shorts/Reels
            if "1080" in resolution:
                return (1080, 1920)
            return (720, 1280)

    @staticmethod
    def is_video_file(file_path: str) -> bool:
        ext = Path(file_path).suffix.lower()
        return ext in VIDEO_EXTENSIONS

    @staticmethod
    def is_image_file(file_path: str) -> bool:
        ext = Path(file_path).suffix.lower()
        return ext in IMAGE_EXTENSIONS

    @staticmethod
    def get_media_duration(file_path: str) -> float:
        """Gets exact media duration via ffprobe."""
        try:
            cmd = [
                "ffprobe", "-v", "error",
                "-show_entries", "format=duration",
                "-of", "default=noprint_wrappers=1:nokey=1",
                str(Path(file_path).resolve())
            ]
            res = subprocess.run(cmd, capture_output=True, text=True, timeout=10)
            if res.returncode == 0 and res.stdout.strip():
                return float(res.stdout.strip())
        except Exception as e:
            logger.warning(f"Failed to probe media duration: {e}")
        return 0.0

    @staticmethod
    def _load_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
        candidates = (
            [
                "C:/Windows/Fonts/seguibl.ttf",
                "C:/Windows/Fonts/arialbd.ttf",
                "C:/Windows/Fonts/calibrib.ttf",
                "C:/Windows/Fonts/NirmalaB.ttf",
                "C:/Windows/Fonts/impact.ttf",
            ]
            if bold
            else [
                "C:/Windows/Fonts/Nirmala.ttf",
                "C:/Windows/Fonts/segoeui.ttf",
                "C:/Windows/Fonts/arial.ttf",
                "C:/Windows/Fonts/calibri.ttf",
            ]
        )
        for path in candidates:
            if Path(path).exists():
                try:
                    return ImageFont.truetype(path, size=size)
                except Exception:
                    continue
        return ImageFont.load_default()

    @staticmethod
    def _wrap_text(draw: ImageDraw.ImageDraw, text: str, font: Any, max_width: int) -> List[str]:
        words = (text or "").split()
        if not words:
            return []
        lines: List[str] = []
        current = words[0]
        for word in words[1:]:
            test = f"{current} {word}"
            bbox = draw.textbbox((0, 0), test, font=font)
            if (bbox[2] - bbox[0]) <= max_width:
                current = test
            else:
                lines.append(current)
                current = word
        lines.append(current)
        return lines

    @classmethod
    def generate_synthetic_slide(
        cls,
        output_image_path: str,
        title: str,
        subtitle: str,
        scene_num: int,
        width: int = 720,
        height: int = 1280,
        palette_index: int = 0,
        graphics_model: Optional[str] = None
    ) -> str:
        """
        Creates a crisp, high-resolution dark-gradient slide using Pillow + TrueType fonts.
        Uses the matched Graphics Model palette when provided.
        """
        dest = Path(output_image_path).resolve()
        dest.parent.mkdir(parents=True, exist_ok=True)

        palettes = [
            ((12, 10, 26), (48, 26, 94), (167, 139, 250)),    # Royal Violet
            ((8, 18, 30), (18, 56, 86), (56, 189, 248)),      # Cyber Cyan
            ((22, 10, 26), (72, 22, 58), (244, 114, 182)),    # Neon Magenta
            ((8, 24, 20), (20, 70, 54), (52, 211, 153)),      # Emerald Glow
        ]
        gm_palette = get_slide_palette_for_graphics(graphics_model)
        col_start, col_mid, col_accent = gm_palette if gm_palette else palettes[palette_index % len(palettes)]

        img = Image.new("RGB", (width, height), color=col_start)
        draw = ImageDraw.Draw(img)

        # Smooth vertical gradient
        for y in range(height):
            ratio = y / max(1, height)
            if ratio < 0.55:
                sub_r = ratio / 0.55
                r = int(col_start[0] + (col_mid[0] - col_start[0]) * sub_r)
                g = int(col_start[1] + (col_mid[1] - col_start[1]) * sub_r)
                b = int(col_start[2] + (col_mid[2] - col_start[2]) * sub_r)
            else:
                sub_r = (ratio - 0.55) / 0.45
                r = int(col_mid[0] + (col_start[0] - col_mid[0]) * sub_r)
                g = int(col_mid[1] + (col_start[1] - col_mid[1]) * sub_r)
                b = int(col_mid[2] + (col_start[2] - col_mid[2]) * sub_r)
            draw.line([(0, y), (width, y)], fill=(r, g, b))

        # Subtle decorative glow rings
        cx, cy = int(width * 0.8), int(height * 0.18)
        rad = int(min(width, height) * 0.35)
        draw.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], outline=(col_accent[0], col_accent[1], col_accent[2]), width=2)

        # Modern card container in center
        margin_x = int(width * 0.08)
        top_y = int(height * 0.22)
        bot_y = int(height * 0.68)
        draw.rounded_rectangle(
            [margin_x, top_y, width - margin_x, bot_y],
            radius=28,
            fill=(15, 17, 28),
            outline=col_accent,
            width=3
        )

        # Top accent strip inside card
        draw.rounded_rectangle(
            [margin_x + 36, top_y + 34, margin_x + 170, top_y + 72],
            radius=18,
            fill=col_accent
        )

        badge_font = cls._load_font(max(18, int(min(width, height) * 0.030)), bold=True)
        title_font = cls._load_font(max(26, int(min(width, height) * 0.052)), bold=True)
        footer_font = cls._load_font(max(14, int(min(width, height) * 0.024)), bold=False)

        draw.text((margin_x + 54, top_y + 42), f"SCENE {scene_num:02d}", fill=(12, 10, 26), font=badge_font)

        max_text_w = (width - margin_x * 2) - 72
        title_lines = cls._wrap_text(draw, title, title_font, max_text_w)
        line_h = int(title_font.size * 1.32) if hasattr(title_font, "size") else 40
        start_t_y = top_y + 105
        for idx, line in enumerate(title_lines[:5]):
            draw.text((margin_x + 36, start_t_y + (idx * line_h)), line, fill=(245, 245, 255), font=title_font)

        # Brand footer
        footer_txt = "AI SHORTS STUDIO PRO"
        fb = draw.textbbox((0, 0), footer_txt, font=footer_font)
        fw = fb[2] - fb[0]
        draw.text(((width - fw) // 2, height - int(height * 0.06)), footer_txt, fill=(140, 150, 175), font=footer_font)

        img.save(dest, format="PNG")
        return str(dest)

    @staticmethod
    def _build_crop_filters(width: int, height: int, crop_mode: str) -> List[str]:
        if crop_mode == "contain":
            return [
                f"scale={width}:{height}:force_original_aspect_ratio=decrease",
                f"pad={width}:{height}:(ow-iw)/2:(oh-ih)/2:color=#0B0B14"
            ]
        if crop_mode == "stretch":
            return [f"scale={width}:{height}"]
        # default: cover — anchor slightly above center (0.35) so heads/faces stay cleanly framed
        return [
            f"scale={width}:{height}:force_original_aspect_ratio=increase",
            f"crop={width}:{height}:(iw-ow)/2:min(ih-oh\\,max(0\\,(ih-oh)*0.30))"
        ]

    @classmethod
    def create_scene_clip(
        cls,
        media_path: Optional[str] = None,
        output_video_path: str = "",
        duration: float = 3.0,
        camera_movement: str = "slow_zoom",
        transition: str = "fade",
        color_preset: str = "none",
        crop_mode: str = "cover",
        width: int = 720,
        height: int = 1280,
        fps: int = 30,
        image_path: Optional[str] = None
    ) -> str:
        """
        Unified scene video clip creator supporting both user IMAGES and user VIDEOS.
        Applies aspect ratio conversion (cover/contain/stretch), Ken Burns motion,
        cinematic color grading, and transitions (fade/dissolve/wipe/slide).
        """
        dest = Path(output_video_path).resolve()
        dest.parent.mkdir(parents=True, exist_ok=True)
        
        actual_input = media_path or image_path
        if not actual_input:
            raise ValueError("media_path or image_path must be provided")

        source = Path(actual_input).resolve()
        if not source.exists():
            raise FileNotFoundError(f"Media file not found: {actual_input}")

        frames = max(1, int(duration * fps))
        color_filter = COLOR_PRESETS.get(color_preset, "")
        crop_filters = cls._build_crop_filters(width, height, crop_mode)

        # Transition filter per scene (CPU-fast & distinct)
        fade_dur = min(0.4, duration / 4)
        transition_filter = ""
        if transition in {"fade", "dissolve"}:
            transition_filter = f"fade=t=in:st=0:d={fade_dur:.2f},fade=t=out:st={max(0.1, duration - fade_dur):.2f}:d={fade_dur:.2f}"
        elif transition == "wipe":
            transition_filter = (
                f"drawbox=x='t*iw/0.35':y=0:w=iw:h=ih:color=black:t=fill:enable='lt(t,0.35)',"
                f"fade=t=out:st={max(0.1, duration - 0.25):.2f}:d=0.25"
            )
        elif transition == "slide":
            transition_filter = (
                f"fade=t=in:st=0:d=0.22,"
                f"drawbox=x='0':y='ih*(1-t/0.25)':w=iw:h=ih:color=#0B0B14:t=fill:enable='lt(t,0.25)',"
                f"fade=t=out:st={max(0.1, duration - 0.25):.2f}:d=0.25"
            )

        if cls.is_video_file(str(source)):
            video_filters = list(crop_filters) + [f"fps={fps}"]
            if color_filter:
                video_filters.append(color_filter)
            if transition_filter:
                video_filters.append(transition_filter)
            video_filters.append("format=yuv420p")

            vf = ",".join(video_filters)
            cmd = [
                "ffmpeg", "-y",
                "-stream_loop", "-1",
                "-i", str(source),
                "-t", str(duration),
                "-vf", vf,
                "-c:v", "libx264",
                "-preset", "veryfast",
                "-crf", "23",
                "-pix_fmt", "yuv420p",
                "-r", str(fps),
                "-an",
                str(dest)
            ]
        else:
            is_zoompan = camera_movement in {"subtle_push", "slow_zoom", "zoom_out", "pan_left", "pan_right"}
            filters = list(crop_filters)
            if camera_movement == "subtle_push":
                # Portrait & identity-safe realistic gentle push-in (1.0 -> 1.045), anchored upper-center to keep faces intact
                filters.append(
                    f"zoompan=z='min(zoom+0.00035,1.045)':x='iw/2-(iw/zoom/2)':y='(ih*0.38)-(ih/zoom*0.38)':d={frames}:s={width}x{height}:fps={fps}"
                )
            elif camera_movement == "slow_zoom":
                filters.append(
                    f"zoompan=z='min(zoom+0.0012,1.12)':x='iw/2-(iw/zoom/2)':y='(ih*0.42)-(ih/zoom*0.42)':d={frames}:s={width}x{height}:fps={fps}"
                )
            elif camera_movement == "zoom_out":
                filters.append(
                    f"zoompan=z='if(lte(zoom,1.0),1.10,max(1.001,zoom-0.0010))':x='iw/2-(iw/zoom/2)':y='(ih*0.42)-(ih/zoom*0.42)':d={frames}:s={width}x{height}:fps={fps}"
                )
            elif camera_movement == "pan_left":
                filters.append(
                    f"zoompan=z=1.08:x='if(lte(on,1),(iw-iw/zoom)/2,max(0,x-0.8))':y='(ih*0.42)-(ih/zoom*0.42)':d={frames}:s={width}x{height}:fps={fps}"
                )
            elif camera_movement == "pan_right":
                filters.append(
                    f"zoompan=z=1.08:x='if(lte(on,1),0,min(iw-iw/zoom,x+0.8))':y='(ih*0.42)-(ih/zoom*0.42)':d={frames}:s={width}x{height}:fps={fps}"
                )

            if color_filter:
                filters.append(color_filter)
            if transition_filter:
                filters.append(transition_filter)
            filters.append("format=yuv420p")

            vf = ",".join(filters)
            cmd = ["ffmpeg", "-y"]
            if not is_zoompan:
                cmd.extend(["-loop", "1", "-t", str(duration)])

            cmd.extend([
                "-i", str(source),
                "-vf", vf,
                "-c:v", "libx264",
                "-preset", "ultrafast",
                "-tune", "stillimage",
                "-crf", "24",
                "-pix_fmt", "yuv420p",
                "-r", str(fps),
                "-t", str(duration),
                "-an",
                str(dest)
            ])

        res = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
        if res.returncode != 0 or not dest.exists():
            error_msg = res.stderr or "FFmpeg clip rendering failed"
            logger.error(f"Scene clip error: {error_msg}")
            raise RuntimeError(f"FFmpeg scene render error: {error_msg[:300]}")

        return str(dest)
