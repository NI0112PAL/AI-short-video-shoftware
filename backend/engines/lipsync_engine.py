import os
import requests
from pathlib import Path
from typing import Dict, Any, Optional
from backend.config import MUSE_TALK_WORKER_URL

class LipSyncEngine:
    """
    Modular lip-sync engine interface for AI Shorts Studio.
    Supports future MuseTalk or SadTalker GPU workers.
    Provides honest status reporting when GPU hardware is unavailable.
    """

    @classmethod
    def check_worker_status(cls, worker_url: Optional[str] = None) -> Dict[str, Any]:
        url = (worker_url or MUSE_TALK_WORKER_URL).rstrip("/")
        try:
            r = requests.get(f"{url}/health", timeout=2.0)
            if r.status_code == 200:
                return {
                    "available": True,
                    "worker_url": url,
                    "status": "Online",
                    "engine": "MuseTalk GPU Worker"
                }
        except Exception:
            pass

        return {
            "available": False,
            "worker_url": url,
            "status": "Hardware unavailable",
            "message": "Neural lip-sync requires a configured GPU worker (MuseTalk). Local 8GB RAM CPU rendering does not support real-time neural face synthesis."
        }

    @classmethod
    def process_lipsync(
        cls,
        face_media_path: str,
        speech_audio_path: str,
        output_video_path: str,
        user_consent_granted: bool = False,
        worker_url: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Processes avatar lip-sync.
        Requires explicit user authorization to prevent unauthorized impersonation.
        """
        if not user_consent_granted:
            return {
                "success": False,
                "status": "Authorization required",
                "error": "Explicit user consent is required to process face likeness or avatar synthesis."
            }

        worker = cls.check_worker_status(worker_url)
        if not worker["available"]:
            return {
                "success": False,
                "status": "Hardware unavailable",
                "error": worker["message"],
                "suggestion": "To use talking avatars, start a MuseTalk/SadTalker GPU server on an external GPU machine or Google Colab and set MUSE_TALK_WORKER_URL in your .env file."
            }

        # If worker is available, dispatch job
        try:
            url = f"{worker['worker_url']}/generate"
            with open(face_media_path, "rb") as f_img, open(speech_audio_path, "rb") as f_aud:
                files = {
                    "face": f_img,
                    "audio": f_aud
                }
                r = requests.post(url, files=files, timeout=180.0)
                if r.status_code == 200:
                    with open(output_video_path, "wb") as f_out:
                        f_out.write(r.content)
                    return {
                        "success": True,
                        "status": "Completed",
                        "output_path": output_video_path
                    }
                return {
                    "success": False,
                    "status": "Failed",
                    "error": f"Worker responded with status {r.status_code}: {r.text}"
                }
        except Exception as e:
            return {
                "success": False,
                "status": "Failed",
                "error": f"Lip-sync worker error: {str(e)}"
            }
