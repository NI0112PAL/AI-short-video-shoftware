import os
import re
from pathlib import Path
from typing import List, Dict, Any, Tuple

SUBTITLE_STYLES = {
    "social_bold": {
        "name": "Social Bold (Viral Yellow & Black Outline)",
        "font_name": "Segoe UI",
        "font_size_scale": 0.038,  # Relative to video height
        "primary_color": "&H0000FFFF",  # Bright Yellow in BGR ASS format
        "outline_color": "&H00000000",  # Black outline
        "back_color": "&H80000000",
        "bold": -1,
        "outline": 4,
        "shadow": 2,
        "border_style": 1
    },
    "neon_highlight": {
        "name": "Neon Cyan & Glow",
        "font_name": "Segoe UI",
        "font_size_scale": 0.038,
        "primary_color": "&H00FFFF00",  # Cyan in BGR ASS
        "outline_color": "&H00330033",  # Deep Violet
        "back_color": "&H00FF00AA",
        "bold": -1,
        "outline": 3,
        "shadow": 3,
        "border_style": 1
    },
    "boxed_minimal": {
        "name": "Boxed Minimal (Clean Opaque Pill)",
        "font_name": "Segoe UI",
        "font_size_scale": 0.032,
        "primary_color": "&H00FFFFFF",  # Pure White
        "outline_color": "&H00000000",
        "back_color": "&HA0000000",     # Dark Translucent Box
        "bold": -1,
        "outline": 1,
        "shadow": 0,
        "border_style": 3              # Opaque box background in ASS
    },
    "classic_cinema": {
        "name": "Classic Cinema (Subtle Shadow)",
        "font_name": "Segoe UI",
        "font_size_scale": 0.030,
        "primary_color": "&H00F0F0F0",
        "outline_color": "&H00111111",
        "back_color": "&H80000000",
        "bold": 0,
        "outline": 2,
        "shadow": 1,
        "border_style": 1
    }
}

class SubtitleEngine:
    @staticmethod
    def format_srt_timestamp(seconds: float) -> str:
        hrs = int(seconds // 3600)
        mins = int((seconds % 3600) // 60)
        secs = int(seconds % 60)
        millis = int(round((seconds - int(seconds)) * 1000))
        return f"{hrs:02d}:{mins:02d}:{secs:02d},{millis:03d}"

    @staticmethod
    def format_ass_timestamp(seconds: float) -> str:
        hrs = int(seconds // 3600)
        mins = int((seconds % 3600) // 60)
        secs = int(seconds % 60)
        centis = int(round((seconds - int(seconds)) * 100))
        return f"{hrs:d}:{mins:02d}:{secs:02d}.{centis:02d}"

    @classmethod
    def split_into_timed_phrases(
        cls,
        text: str,
        start_time: float,
        duration: float,
        max_words_per_phrase: int = 4
    ) -> List[Tuple[float, float, str]]:
        """
        Splits dialogue into short, viral social media phrases and proportions
        the timing so words appear dynamically instead of sitting as a static paragraph.
        """
        clean_text = text.strip()
        if not clean_text:
            return []

        # Split on sentence punctuation or chunk by words
        words = clean_text.split()
        if len(words) <= max_words_per_phrase:
            return [(start_time, start_time + duration, clean_text)]

        # Group words into short punchy phrases
        phrases = []
        for i in range(0, len(words), max_words_per_phrase):
            phrases.append(" ".join(words[i:i + max_words_per_phrase]))

        # Calculate time per phrase weighted by character count
        total_chars = sum(len(p) for p in phrases) or 1
        timed_phrases = []
        curr_t = start_time

        for i, phrase in enumerate(phrases):
            weight = len(phrase) / total_chars
            p_dur = max(0.8, round(duration * weight, 2))
            # Ensure within total
            end_t = min(start_time + duration, curr_t + p_dur)
            if i == len(phrases) - 1:
                end_t = start_time + duration
            timed_phrases.append((curr_t, end_t, phrase))
            curr_t = end_t

        return timed_phrases

    @classmethod
    def generate_srt(
        cls,
        scenes: List[Dict[str, Any]],
        output_srt_path: str
    ) -> str:
        """Generates standard SRT subtitles with dynamic phrase pacing."""
        dest = Path(output_srt_path).resolve()
        dest.parent.mkdir(parents=True, exist_ok=True)

        lines = []
        counter = 1
        current_time = 0.0

        for s in scenes:
            text = str(s.get("subtitle") or s.get("dialogue", "")).strip()
            dur = float(s.get("duration_seconds", 5.0))
            if text:
                phrases = cls.split_into_timed_phrases(text, current_time, dur)
                for start_t, end_t, phrase_text in phrases:
                    lines.append(str(counter))
                    lines.append(f"{cls.format_srt_timestamp(start_t)} --> {cls.format_srt_timestamp(end_t)}")
                    lines.append(phrase_text)
                    lines.append("")
                    counter += 1
            current_time += dur

        with open(dest, "w", encoding="utf-8") as f:
            f.write("\n".join(lines))
        return str(dest)

    @classmethod
    def generate_ass(
        cls,
        scenes: List[Dict[str, Any]],
        output_ass_path: str,
        style_preset: str = "social_bold",
        position: str = "bottom_safe",  # bottom_safe, center, top
        video_width: int = 720,
        video_height: int = 1280
    ) -> str:
        """
        Generates Advanced SubStation Alpha (.ass) with custom styling,
        highlighting, and safe-area margins.
        """
        dest = Path(output_ass_path).resolve()
        dest.parent.mkdir(parents=True, exist_ok=True)

        preset = SUBTITLE_STYLES.get(style_preset, SUBTITLE_STYLES["social_bold"])
        font_size = max(18, int(video_height * preset["font_size_scale"]))

        # Safe area positioning
        if position == "top":
            align = 8
            margin_v = int(video_height * 0.12)
        elif position == "center":
            align = 5
            margin_v = 0
        else:  # bottom_safe (18% above bottom so TikTok/Reels UI buttons never overlap)
            align = 2
            margin_v = int(video_height * 0.18)

        header = f"""[Script Info]
Title: AI Shorts Studio Pro Captions
ScriptType: v4.00+
WrapStyle: 0
ScaledBorderAndShadow: yes
PlayResX: {video_width}
PlayResY: {video_height}

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,{preset["font_name"]},{font_size},{preset["primary_color"]},&H000000FF,{preset["outline_color"]},{preset["back_color"]},{preset["bold"]},0,0,0,100,100,0,0,{preset["border_style"]},{preset["outline"]},{preset["shadow"]},{align},30,30,{margin_v},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
        events = []
        current_time = 0.0

        for s in scenes:
            text = str(s.get("subtitle") or s.get("dialogue", "")).strip()
            dur = float(s.get("duration_seconds", 5.0))

            if text:
                phrases = cls.split_into_timed_phrases(text, current_time, dur)
                for start_t, end_t, phrase in phrases:
                    clean = phrase.replace("\n", "\\N").replace("{", "(").replace("}", ")")
                    # Pop first word with highlight color if preset is social_bold
                    words = clean.split()
                    if len(words) > 1 and style_preset == "social_bold":
                        highlighted = f"{{\\c&H00FFFFFF&}}{words[0]}{{\\c{preset['primary_color']}&}} " + " ".join(words[1:])
                    else:
                        highlighted = clean

                    events.append(
                        f"Dialogue: 0,{cls.format_ass_timestamp(start_t)},{cls.format_ass_timestamp(end_t)},Default,,0,0,0,,{highlighted}"
                    )

            current_time += dur

        with open(dest, "w", encoding="utf-8") as f:
            f.write(header + "\n".join(events) + "\n")

        return str(dest)
