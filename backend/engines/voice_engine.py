import os
import shutil
import subprocess
import base64
import uuid
import logging
import asyncio
from abc import ABC, abstractmethod
from pathlib import Path
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone

from backend.config import CUSTOM_VOICES_DIR, TEMP_DIR
from backend.database.db import get_db_connection
from backend.engines.models_catalog import VOICE_MODELS, get_voice_model

logger = logging.getLogger("voice_engine")


def _apply_ffmpeg_voice_fx(
    input_audio_path: str,
    output_wav_path: str,
    rate: float = 1.0,
    pitch: float = 1.0,
    volume: int = 100
) -> bool:
    """Normalizes audio to 44.1kHz mono WAV and optionally applies pitch/speed/volume FX via FFmpeg."""
    if not shutil.which("ffmpeg"):
        return False

    rate_val = max(0.5, min(2.0, float(rate or 1.0)))
    pitch_val = max(0.65, min(1.5, float(pitch or 1.0)))
    vol_val = max(0.0, min(2.0, float(volume if volume is not None else 100) / 100.0))

    filters = []
    if abs(pitch_val - 1.0) > 0.02:
        inv = max(0.5, min(2.0, 1.0 / pitch_val))
        filters.append(f"asetrate=44100*{pitch_val:.3f}")
        filters.append("aresample=44100")
        filters.append(f"atempo={inv:.3f}")
    if abs(rate_val - 1.0) > 0.02:
        filters.append(f"atempo={rate_val:.3f}")
    if abs(vol_val - 1.0) > 0.02:
        filters.append(f"volume={vol_val:.2f}")

    cmd = ["ffmpeg", "-y", "-i", str(Path(input_audio_path).resolve()), "-ar", "44100", "-ac", "1"]
    if filters:
        cmd.extend(["-af", ",".join(filters)])
    cmd.extend(["-c:a", "pcm_s16le", str(Path(output_wav_path).resolve())])

    res = subprocess.run(cmd, capture_output=True, text=True, timeout=45)
    return res.returncode == 0 and Path(output_wav_path).exists() and Path(output_wav_path).stat().st_size > 0


class BaseTTSProvider(ABC):
    """Abstract base class for all Text-to-Speech providers."""
    @property
    @abstractmethod
    def name(self) -> str:
        pass

    @abstractmethod
    def is_available(self) -> bool:
        pass

    @abstractmethod
    def list_voices(self) -> List[Dict[str, Any]]:
        pass

    @abstractmethod
    def synthesize(
        self,
        text: str,
        output_wav_path: str,
        voice_id: Optional[str] = None,
        rate: float = 1.0,
        volume: int = 100,
        pitch: float = 1.0,
        model_path: Optional[str] = None
    ) -> Dict[str, Any]:
        pass


class WindowsSAPI5Provider(BaseTTSProvider):
    """Native Windows Speech (SAPI5) provider via safe PowerShell invocation."""
    @property
    def name(self) -> str:
        return "Windows SAPI5"

    def is_available(self) -> bool:
        return os.name == "nt"

    def list_voices(self) -> List[Dict[str, Any]]:
        ps_script = """
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
foreach ($v in $synth.GetInstalledVoices()) {
    $info = $v.VoiceInfo
    Write-Output ($info.Name + "|||" + $info.Culture.Name + "|||" + $info.Gender)
}
$synth.Dispose()
"""
        voices = []
        try:
            res = subprocess.run(
                ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps_script],
                capture_output=True,
                text=True,
                timeout=8
            )
            if res.returncode == 0:
                for line in res.stdout.strip().splitlines():
                    parts = line.strip().split("|||")
                    if len(parts) >= 2:
                        name = parts[0].strip()
                        culture = parts[1].strip()
                        gender = parts[2].strip() if len(parts) > 2 else "Unknown"
                        is_hindi = "hi" in culture.lower()
                        voices.append({
                            "id": name,
                            "name": name,
                            "culture": culture,
                            "gender": gender,
                            "supports_hindi": is_hindi,
                            "engine": "Windows SAPI5",
                            "is_custom": False
                        })
        except Exception as e:
            logger.warning(f"Could not query Windows SAPI5 voices: {e}")

        if not voices:
            voices.append({
                "id": "Microsoft David Desktop",
                "name": "Microsoft David (English US)",
                "culture": "en-US",
                "gender": "Male",
                "supports_hindi": False,
                "engine": "Windows SAPI5",
                "is_custom": False
            })
        return voices

    def synthesize(
        self,
        text: str,
        output_wav_path: str,
        voice_id: Optional[str] = None,
        rate: float = 1.0,
        volume: int = 100,
        pitch: float = 1.0,
        model_path: Optional[str] = None
    ) -> Dict[str, Any]:
        if not text.strip():
            raise ValueError("Narration text cannot be empty.")

        dest = Path(output_wav_path).resolve()
        dest.parent.mkdir(parents=True, exist_ok=True)
        raw_dest = dest.with_name(f"_raw_{uuid.uuid4().hex[:6]}_{dest.name}") if abs(pitch - 1.0) > 0.02 else dest

        # Convert rate multiplier (0.5 to 2.0) to SAPI rate integer (-10 to 10)
        sapi_rate = int(round((max(0.5, min(2.0, float(rate or 1.0))) - 1.0) * 10))
        sapi_rate = max(-10, min(10, sapi_rate))

        text_b64 = base64.b64encode(text.encode("utf-8")).decode("ascii")
        dest_str = str(raw_dest).replace("'", "''")
        selected_voice = (voice_id or "").replace("'", "''")
        if selected_voice == "default":
            selected_voice = ""

        ps_script = f"""
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.Rate = {sapi_rate}
$synth.Volume = {max(0, min(100, int(volume)))}

$voiceName = '{selected_voice}'
if ($voiceName -ne '') {{
    try {{
        $synth.SelectVoice($voiceName)
    }} catch {{
        Write-Warning "Voice $voiceName not found, using default."
    }}
}}

$textBytes = [System.Convert]::FromBase64String('{text_b64}')
$text = [System.Text.Encoding]::UTF8.GetString($textBytes)

$synth.SetOutputToWaveFile('{dest_str}')
$synth.Speak($text)
$synth.Dispose()
"""
        try:
            res = subprocess.run(
                ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps_script],
                capture_output=True,
                text=True,
                timeout=30
            )
            if res.returncode != 0 or not raw_dest.exists() or raw_dest.stat().st_size == 0:
                error_msg = res.stderr.strip() or "Failed to synthesize speech"
                raise RuntimeError(f"Windows Speech synthesis failed: {error_msg}")

            if raw_dest != dest:
                ok = _apply_ffmpeg_voice_fx(str(raw_dest), str(dest), rate=1.0, pitch=pitch, volume=100)
                if not ok:
                    shutil.copy2(raw_dest, dest)
        finally:
            if raw_dest != dest and raw_dest.exists():
                try:
                    raw_dest.unlink()
                except Exception:
                    pass

        return {
            "success": True,
            "file_path": str(dest),
            "file_size": dest.stat().st_size,
            "engine": "Windows SAPI5",
            "voice_used": selected_voice or "default"
        }


class PiperTTSProvider(BaseTTSProvider):
    """Real adapter for offline Piper neural speech models (ONNX runtime)."""
    @property
    def name(self) -> str:
        return "Piper Offline Neural TTS"

    def is_available(self) -> bool:
        return shutil.which("piper") is not None

    def list_voices(self) -> List[Dict[str, Any]]:
        if not self.is_available():
            return []
        voices = []
        models_dir = CUSTOM_VOICES_DIR / "piper_models"
        if models_dir.exists():
            for onnx in models_dir.glob("*.onnx"):
                stem = onnx.stem
                voices.append({
                    "id": f"piper:{stem}",
                    "name": f"Piper {stem.replace('_', ' ').title()}",
                    "culture": "hi-IN" if "hi" in stem.lower() else "en-US",
                    "gender": "Neural",
                    "supports_hindi": "hi" in stem.lower(),
                    "engine": "Piper TTS",
                    "is_custom": False
                })
        return voices

    def synthesize(
        self,
        text: str,
        output_wav_path: str,
        voice_id: Optional[str] = None,
        rate: float = 1.0,
        volume: int = 100,
        pitch: float = 1.0,
        model_path: Optional[str] = None
    ) -> Dict[str, Any]:
        piper_bin = shutil.which("piper")
        if not piper_bin:
            raise RuntimeError("Piper TTS binary not found in PATH.")

        onnx_file = None
        if model_path and Path(model_path).exists():
            onnx_file = Path(model_path)
        elif voice_id:
            clean_id = voice_id.replace("piper:", "")
            candidate = CUSTOM_VOICES_DIR / "piper_models" / f"{clean_id}.onnx"
            if candidate.exists():
                onnx_file = candidate

        if not onnx_file:
            raise RuntimeError("Piper ONNX model file not found. Place .onnx model in data/custom_voices/piper_models/.")

        dest = Path(output_wav_path).resolve()
        dest.parent.mkdir(parents=True, exist_ok=True)
        raw_dest = dest.with_name(f"_piper_{uuid.uuid4().hex[:6]}.wav")
        length_scale = max(0.5, min(2.0, 1.0 / max(0.5, min(2.0, float(rate or 1.0)))))

        try:
            cmd = [piper_bin, "--model", str(onnx_file), "--output_file", str(raw_dest), "--length_scale", f"{length_scale:.2f}"]
            res = subprocess.run(cmd, input=text, capture_output=True, text=True, timeout=60)
            if res.returncode != 0 or not raw_dest.exists():
                raise RuntimeError(f"Piper TTS failed: {res.stderr[:250]}")

            if abs(pitch - 1.0) > 0.02 or volume != 100:
                if not _apply_ffmpeg_voice_fx(str(raw_dest), str(dest), rate=1.0, pitch=pitch, volume=volume):
                    shutil.copy2(raw_dest, dest)
            else:
                shutil.copy2(raw_dest, dest)
        finally:
            if raw_dest.exists():
                try:
                    raw_dest.unlink()
                except Exception:
                    pass

        return {
            "success": True,
            "file_path": str(dest),
            "file_size": dest.stat().st_size,
            "engine": "Piper TTS",
            "voice_used": str(onnx_file.name)
        }


class EdgeTTSProvider(BaseTTSProvider):
    """Free Microsoft Neural TTS via edge-tts (genuine Indian Hindi & Indian English voices!)."""
    PRESET_VOICES = [
        {"id": "edge:hi-IN-MadhurNeural", "name": "Madhur (Indian Hindi Male Neural)", "culture": "hi-IN", "gender": "Male", "supports_hindi": True, "engine": "Edge Neural TTS (India)", "is_custom": False},
        {"id": "edge:hi-IN-SwaraNeural", "name": "Swara (Indian Hindi Female Neural)", "culture": "hi-IN", "gender": "Female", "supports_hindi": True, "engine": "Edge Neural TTS (India)", "is_custom": False},
        {"id": "edge:en-IN-PrabhatNeural", "name": "Prabhat (Indian English Male Neural)", "culture": "en-IN", "gender": "Male", "supports_hindi": True, "engine": "Edge Neural TTS (India)", "is_custom": False},
        {"id": "edge:en-IN-NeerjaNeural", "name": "Neerja (Indian English Female Neural)", "culture": "en-IN", "gender": "Female", "supports_hindi": True, "engine": "Edge Neural TTS (India)", "is_custom": False},
        {"id": "edge:en-US-AriaNeural", "name": "Aria (English US Neural Female)", "culture": "en-US", "gender": "Female", "supports_hindi": False, "engine": "Edge Neural TTS", "is_custom": False},
        {"id": "edge:en-US-GuyNeural", "name": "Guy (English US Neural Male)", "culture": "en-US", "gender": "Male", "supports_hindi": False, "engine": "Edge Neural TTS", "is_custom": False},
    ]

    @property
    def name(self) -> str:
        return "Edge Neural TTS (Optional Online)"

    def is_available(self) -> bool:
        try:
            import edge_tts  # noqa: F401
            return True
        except ImportError:
            return False

    def list_voices(self) -> List[Dict[str, Any]]:
        return list(self.PRESET_VOICES) if self.is_available() else []

    def synthesize(
        self,
        text: str,
        output_wav_path: str,
        voice_id: Optional[str] = None,
        rate: float = 1.0,
        volume: int = 100,
        pitch: float = 1.0,
        model_path: Optional[str] = None
    ) -> Dict[str, Any]:
        import edge_tts

        voice_name = (voice_id or "en-US-AriaNeural").replace("edge:", "")
        rate_pct = int(round((max(0.5, min(2.0, float(rate or 1.0))) - 1.0) * 100))
        rate_str = f"{rate_pct:+d}%"
        dest = Path(output_wav_path).resolve()
        dest.parent.mkdir(parents=True, exist_ok=True)
        tmp_mp3 = dest.with_name(f"_edge_{uuid.uuid4().hex[:6]}.mp3")

        async def _run():
            comm = edge_tts.Communicate(text=text, voice=voice_name, rate=rate_str)
            await comm.save(str(tmp_mp3))

        try:
            asyncio.run(_run())
            if not tmp_mp3.exists() or tmp_mp3.stat().st_size == 0:
                raise RuntimeError("Edge TTS returned empty audio.")
            ok = _apply_ffmpeg_voice_fx(str(tmp_mp3), str(dest), rate=1.0, pitch=pitch, volume=volume)
            if not ok:
                raise RuntimeError("Failed to convert Edge TTS audio to WAV.")
        finally:
            if tmp_mp3.exists():
                try:
                    tmp_mp3.unlink()
                except Exception:
                    pass

        return {
            "success": True,
            "file_path": str(dest),
            "file_size": dest.stat().st_size,
            "engine": "Edge Neural TTS",
            "voice_used": voice_name
        }


class CustomVoiceService:
    """CRUD manager for user-created custom voice profiles (presets, recordings, and Piper models)."""

    @staticmethod
    def list_custom_voices() -> List[Dict[str, Any]]:
        conn = get_db_connection()
        try:
            rows = conn.execute("SELECT * FROM custom_voices ORDER BY created_at DESC").fetchall()
            results = []
            for r in rows:
                d = dict(r)
                results.append({
                    "id": f"custom:{d['id']}",
                    "raw_id": d["id"],
                    "name": d["name"],
                    "provider": d["provider"],
                    "base_voice_id": d["base_voice_id"] or "",
                    "language": d["language"] or "en",
                    "culture": "hi-IN" if (d["language"] or "").lower().startswith("hi") else "en-US",
                    "gender": d["gender"] or "Custom",
                    "rate": float(d["rate"] or 1.0),
                    "pitch": float(d["pitch"] or 1.0),
                    "volume": int(d["volume"] if d["volume"] is not None else 100),
                    "sample_audio_path": d["sample_audio_path"] or "",
                    "sample_url": f"/api/voices/custom/{d['id']}/sample" if d["sample_audio_path"] else "",
                    "model_path": d["model_path"] or "",
                    "notes": d["notes"] or "",
                    "supports_hindi": (d["language"] or "").lower().startswith("hi"),
                    "engine": f"Custom ({d['provider'].title()})",
                    "is_custom": True,
                    "created_at": str(d["created_at"])
                })
            return results
        finally:
            conn.close()

    @staticmethod
    def get_custom_voice(voice_id: str) -> Optional[Dict[str, Any]]:
        raw_id = voice_id.replace("custom:", "")
        conn = get_db_connection()
        try:
            row = conn.execute("SELECT * FROM custom_voices WHERE id = ?", (raw_id,)).fetchone()
            if not row:
                return None
            d = dict(row)
            return {
                "id": f"custom:{d['id']}",
                "raw_id": d["id"],
                "name": d["name"],
                "provider": d["provider"],
                "base_voice_id": d["base_voice_id"] or "",
                "language": d["language"] or "en",
                "gender": d["gender"] or "Custom",
                "rate": float(d["rate"] or 1.0),
                "pitch": float(d["pitch"] or 1.0),
                "volume": int(d["volume"] if d["volume"] is not None else 100),
                "sample_audio_path": d["sample_audio_path"] or "",
                "sample_url": f"/api/voices/custom/{d['id']}/sample" if d["sample_audio_path"] else "",
                "model_path": d["model_path"] or "",
                "notes": d["notes"] or "",
                "is_custom": True,
                "created_at": str(d["created_at"])
            }
        finally:
            conn.close()

    @staticmethod
    def create_custom_voice(
        name: str,
        provider: str = "preset",
        base_voice_id: str = "",
        language: str = "en",
        gender: str = "Custom",
        rate: float = 1.0,
        pitch: float = 1.0,
        volume: int = 100,
        sample_audio_path: str = "",
        model_path: str = "",
        notes: str = ""
    ) -> Dict[str, Any]:
        vid = str(uuid.uuid4())[:10]
        now = datetime.now(timezone.utc).isoformat()
        conn = get_db_connection()
        try:
            with conn:
                conn.execute(
                    """
                    INSERT INTO custom_voices (
                        id, name, provider, base_voice_id, language, gender,
                        rate, pitch, volume, sample_audio_path, model_path, notes, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        vid, name.strip(), provider, base_voice_id, language, gender,
                        max(0.5, min(2.0, float(rate))),
                        max(0.65, min(1.5, float(pitch))),
                        max(0, min(100, int(volume))),
                        sample_audio_path, model_path, notes, now
                    )
                )
        finally:
            conn.close()
        return CustomVoiceService.get_custom_voice(vid)  # type: ignore[return-value]

    @staticmethod
    def update_custom_voice(voice_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        raw_id = voice_id.replace("custom:", "")
        allowed = {"name", "base_voice_id", "language", "gender", "rate", "pitch", "volume", "model_path", "notes"}
        fields = []
        vals = []
        for k, v in updates.items():
            if k in allowed and v is not None:
                if k == "rate":
                    v = max(0.5, min(2.0, float(v)))
                elif k == "pitch":
                    v = max(0.65, min(1.5, float(v)))
                elif k == "volume":
                    v = max(0, min(100, int(v)))
                fields.append(f"{k} = ?")
                vals.append(v)
        if not fields:
            return CustomVoiceService.get_custom_voice(raw_id)
        vals.append(raw_id)
        conn = get_db_connection()
        try:
            with conn:
                conn.execute(f"UPDATE custom_voices SET {', '.join(fields)} WHERE id = ?", vals)
        finally:
            conn.close()
        return CustomVoiceService.get_custom_voice(raw_id)

    @staticmethod
    def delete_custom_voice(voice_id: str) -> bool:
        raw_id = voice_id.replace("custom:", "")
        existing = CustomVoiceService.get_custom_voice(raw_id)
        if not existing:
            return False
        sample_p = existing.get("sample_audio_path")
        if sample_p:
            p = Path(sample_p)
            if p.exists() and CUSTOM_VOICES_DIR.resolve() in p.resolve().parents:
                try:
                    p.unlink()
                except Exception:
                    pass
        conn = get_db_connection()
        try:
            with conn:
                cur = conn.execute("DELETE FROM custom_voices WHERE id = ?", (raw_id,))
                return cur.rowcount > 0
        finally:
            conn.close()


class VoiceEngine:
    """Master Voice Engine orchestrating pluggable TTS providers and Custom Voice profiles."""
    _providers: Dict[str, BaseTTSProvider] = {
        "sapi5": WindowsSAPI5Provider(),
        "piper": PiperTTSProvider(),
        "edge": EdgeTTSProvider(),
    }
    _cached_system_voices: Optional[List[Dict[str, Any]]] = None

    @classmethod
    def get_system_voices(cls) -> List[Dict[str, Any]]:
        if cls._cached_system_voices is None:
            all_voices: List[Dict[str, Any]] = []
            for provider in cls._providers.values():
                if provider.is_available():
                    all_voices.extend(provider.list_voices())
            cls._cached_system_voices = all_voices
        return cls._cached_system_voices

    @classmethod
    def get_installed_voices(cls) -> List[Dict[str, Any]]:
        """Returns custom voices, built-in Voice Models (male/female/child), and system/neural voices."""
        custom = CustomVoiceService.list_custom_voices()
        system = cls.get_system_voices()
        return custom + list(VOICE_MODELS) + system

    @classmethod
    def _pick_system_voice_by_gender(cls, target_gender: str) -> str:
        target = (target_gender or "").lower()
        for v in cls.get_system_voices():
            if v.get("engine") == "Windows SAPI5":
                if target == "female" and "female" in str(v.get("gender", "")).lower():
                    return v["id"]
                if target == "male" and "male" in str(v.get("gender", "")).lower():
                    return v["id"]
        return "default"

    @classmethod
    def get_provider_status(cls) -> Dict[str, Any]:
        return {
            key: {
                "name": prov.name,
                "available": prov.is_available(),
                "voices_count": len(prov.list_voices()) if prov.is_available() else 0
            }
            for key, prov in cls._providers.items()
        }

    @classmethod
    def has_hindi_support(cls) -> bool:
        voices = cls.get_installed_voices()
        return any(v.get("supports_hindi", False) for v in voices)

    @classmethod
    def normalize_uploaded_audio_to_wav(cls, source_path: str, dest_wav_path: str, rate: float = 1.0, pitch: float = 1.0, volume: int = 100) -> str:
        """Converts any uploaded/recorded audio file into clean 44.1kHz mono WAV."""
        ok = _apply_ffmpeg_voice_fx(source_path, dest_wav_path, rate=rate, pitch=pitch, volume=volume)
        if not ok:
            raise RuntimeError("Failed to process custom voice audio with FFmpeg.")
        return dest_wav_path

    @classmethod
    def synthesize_to_wav(
        cls,
        text: str,
        output_wav_path: str,
        voice_id: Optional[str] = None,
        rate: float = 1.0,
        volume: int = 100,
        pitch: float = 1.0,
        provider_name: str = "auto"
    ) -> Dict[str, Any]:
        """Synthesizes text using custom voice profile, Edge Neural, Piper, or Windows SAPI5."""
        selected = (voice_id or "").strip()
        effective_rate = float(rate or 1.0)
        effective_pitch = float(pitch or 1.0)
        effective_volume = int(volume if volume is not None else 100)
        model_path = None
        chosen_provider = provider_name

        # Resolve built-in Voice Model (model:<key> — Adult Male, Adult Female, Male Child, Female Child, Senior Male, Senior Female)
        if selected.startswith("model:"):
            vm = get_voice_model(selected)
            if vm:
                effective_rate = vm["rate"] * (effective_rate if abs(effective_rate - 1.0) > 0.02 else 1.0)
                effective_pitch = vm["pitch"] * (effective_pitch if abs(effective_pitch - 1.0) > 0.02 else 1.0)
                effective_volume = vm["volume"]
                pref_edge = vm.get("preferred_edge_voice", "")
                if pref_edge and cls._providers["edge"].is_available():
                    chosen_provider = "edge"
                    selected = pref_edge
                else:
                    chosen_provider = "sapi5"
                    selected = cls._pick_system_voice_by_gender(vm["gender"])

        # Resolve custom voice profile (custom:<id>)
        if selected.startswith("custom:"):
            cv = CustomVoiceService.get_custom_voice(selected)
            if cv:
                effective_rate = cv["rate"] * (effective_rate if abs(effective_rate - 1.0) > 0.02 else 1.0)
                effective_pitch = cv["pitch"] * (effective_pitch if abs(effective_pitch - 1.0) > 0.02 else 1.0)
                effective_volume = cv["volume"]
                model_path = cv.get("model_path") or None
                if cv["provider"] == "piper" and cls._providers["piper"].is_available() and model_path:
                    chosen_provider = "piper"
                    selected = cv.get("base_voice_id") or selected
                elif cv["provider"] == "edge" and cls._providers["edge"].is_available():
                    chosen_provider = "edge"
                    selected = cv.get("base_voice_id") or "edge:hi-IN-SwaraNeural"
                else:
                    # Preset or Recording fallback: synthesize via base voice with tuned pitch/rate/volume
                    selected = cv.get("base_voice_id") or "default"
                    if selected.startswith("edge:"):
                        chosen_provider = "edge"
                    elif selected.startswith("piper:"):
                        chosen_provider = "piper"
                    else:
                        chosen_provider = "sapi5"

        # Auto-detect provider from voice_id prefix
        if chosen_provider == "auto":
            if selected.startswith("edge:") and cls._providers["edge"].is_available():
                chosen_provider = "edge"
            elif selected.startswith("piper:") and cls._providers["piper"].is_available():
                chosen_provider = "piper"
            else:
                chosen_provider = "sapi5"

        provider = cls._providers.get(chosen_provider, cls._providers["sapi5"])
        if not provider.is_available():
            provider = cls._providers["sapi5"]

        return provider.synthesize(
            text=text,
            output_wav_path=output_wav_path,
            voice_id=selected,
            rate=effective_rate,
            volume=effective_volume,
            pitch=effective_pitch,
            model_path=model_path
        )

    @staticmethod
    def measure_audio_duration(file_path: str) -> float:
        """Measures exact audio duration in seconds using ffprobe."""
        try:
            cmd = [
                "ffprobe", "-v", "error",
                "-show_entries", "format=duration",
                "-of", "default=noprint_wrappers=1:nokey=1",
                str(Path(file_path).resolve())
            ]
            res = subprocess.run(cmd, capture_output=True, text=True, timeout=5)
            if res.returncode == 0 and res.stdout.strip():
                return float(res.stdout.strip())
        except Exception:
            pass
        return 0.0
