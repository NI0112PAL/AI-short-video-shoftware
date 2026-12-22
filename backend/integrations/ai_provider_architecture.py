from abc import ABC, abstractmethod
from typing import Dict, Any, List, Optional, Tuple
from enum import Enum

class AICapability(str, Enum):
    TEXT_TO_IMAGE = "text_to_image"
    TEXT_TO_VIDEO = "text_to_video"
    IMAGE_TO_VIDEO = "image_to_video"
    SPEECH_TO_VIDEO = "speech_to_video"
    AVATAR_LIPSYNC = "avatar_lipsync"
    VIDEO_TO_VIDEO = "video_to_video"

class BaseAIProvider(ABC):
    """
    Standard architectural contract for all AI and Generative Video providers
    in AI Shorts Studio V2.
    """
    @property
    @abstractmethod
    def provider_id(self) -> str:
        pass

    @property
    @abstractmethod
    def display_name(self) -> str:
        pass

    @property
    @abstractmethod
    def supported_capabilities(self) -> List[AICapability]:
        pass

    @property
    @abstractmethod
    def hardware_requirements(self) -> Dict[str, Any]:
        pass

    @abstractmethod
    def get_availability(self) -> Dict[str, Any]:
        """Returns availability status, active models, and hardware readiness."""
        pass

    @abstractmethod
    def validate_inputs(self, capability: AICapability, inputs: Dict[str, Any]) -> Tuple[bool, Optional[str]]:
        pass

    @abstractmethod
    def submit_job(self, capability: AICapability, inputs: Dict[str, Any]) -> Dict[str, Any]:
        """Submits a generation job and returns job reference."""
        pass

    @abstractmethod
    def track_progress(self, job_id: str) -> Dict[str, Any]:
        """Returns normalized status: queued, running, completed, or failed with percentage."""
        pass


class LocalCPUProvider(BaseAIProvider):
    """Native CPU-Safe Provider utilizing FFmpeg, Pillow, and Windows SAPI5."""
    @property
    def provider_id(self) -> str:
        return "local_cpu"

    @property
    def display_name(self) -> str:
        return "Local CPU Studio Engine"

    @property
    def supported_capabilities(self) -> List[AICapability]:
        return [
            AICapability.IMAGE_TO_VIDEO,
            AICapability.SPEECH_TO_VIDEO,
            AICapability.VIDEO_TO_VIDEO
        ]

    @property
    def hardware_requirements(self) -> Dict[str, Any]:
        return {
            "min_ram_gb": 8,
            "gpu_required": False,
            "notes": "Optimized for 8GB RAM Windows machines without dedicated GPU."
        }

    def get_availability(self) -> Dict[str, Any]:
        import shutil
        has_ffmpeg = shutil.which("ffmpeg") is not None
        return {
            "available": has_ffmpeg,
            "status": "Operational" if has_ffmpeg else "FFmpeg Missing",
            "models": ["FFmpeg 9.0 Ken Burns Engine", "Pillow Slide Compositor", "SAPI5 Voice Synth"]
        }

    def validate_inputs(self, capability: AICapability, inputs: Dict[str, Any]) -> tuple[bool, Optional[str]]:
        if capability not in self.supported_capabilities:
            return False, f"Capability {capability} not supported on Local CPU."
        return True, None

    def submit_job(self, capability: AICapability, inputs: Dict[str, Any]) -> Dict[str, Any]:
        return {"status": "submitted", "engine": "local_cpu"}

    def track_progress(self, job_id: str) -> Dict[str, Any]:
        return {"status": "running", "progress": 100}


class ComfyUIProvider(BaseAIProvider):
    """External GPU Provider for ComfyUI Diffusion Workflows (Wan2.1 / SVD)."""
    def __init__(self, base_url: str = "http://127.0.0.1:8188"):
        self.base_url = base_url

    @property
    def provider_id(self) -> str:
        return "comfyui_worker"

    @property
    def display_name(self) -> str:
        return "External ComfyUI Worker (GPU)"

    @property
    def supported_capabilities(self) -> List[AICapability]:
        return [
            AICapability.TEXT_TO_IMAGE,
            AICapability.TEXT_TO_VIDEO,
            AICapability.IMAGE_TO_VIDEO
        ]

    @property
    def hardware_requirements(self) -> Dict[str, Any]:
        return {
            "min_vram_gb": 12,
            "gpu_required": True,
            "recommended_gpu": "NVIDIA RTX 3060 / 4070+",
            "notes": "External worker URL must be running and reachable on LAN or localhost."
        }

    def get_availability(self) -> Dict[str, Any]:
        import requests
        try:
            r = requests.get(f"{self.base_url}/system_stats", timeout=1.5)
            if r.status_code == 200:
                return {"available": True, "status": "Connected", "worker_url": self.base_url}
        except Exception:
            pass
        return {
            "available": False,
            "status": "Hardware unavailable (No external GPU worker detected)",
            "worker_url": self.base_url
        }

    def validate_inputs(self, capability: AICapability, inputs: Dict[str, Any]) -> tuple[bool, Optional[str]]:
        health = self.get_availability()
        if not health["available"]:
            return False, "ComfyUI worker is unreachable."
        return True, None

    def submit_job(self, capability: AICapability, inputs: Dict[str, Any]) -> Dict[str, Any]:
        return {"status": "queued", "provider": "comfyui"}

    def track_progress(self, job_id: str) -> Dict[str, Any]:
        return {"status": "running", "progress": 0}


class MuseTalkLipSyncProvider(BaseAIProvider):
    """External Worker for Neural Lip-Sync Face Synthesis (MuseTalk / SadTalker)."""
    def __init__(self, base_url: str = "http://localhost:8088"):
        self.base_url = base_url

    @property
    def provider_id(self) -> str:
        return "musetalk_lipsync"

    @property
    def display_name(self) -> str:
        return "External MuseTalk Lip-Sync Worker"

    @property
    def supported_capabilities(self) -> List[AICapability]:
        return [AICapability.AVATAR_LIPSYNC]

    @property
    def hardware_requirements(self) -> Dict[str, Any]:
        return {
            "min_vram_gb": 12,
            "gpu_required": True,
            "notes": "Requires external GPU worker running MuseTalk inference server."
        }

    def get_availability(self) -> Dict[str, Any]:
        import requests
        try:
            r = requests.get(f"{self.base_url}/health", timeout=1.5)
            if r.status_code == 200:
                return {"available": True, "status": "Connected"}
        except Exception:
            pass
        return {
            "available": False,
            "status": "Hardware unavailable (Neural lip-sync requires a configured GPU worker)",
            "worker_url": self.base_url
        }

    def validate_inputs(self, capability: AICapability, inputs: Dict[str, Any]) -> tuple[bool, Optional[str]]:
        if not inputs.get("consent_granted"):
            return False, "Explicit user consent is mandatory for facial likeness synthesis."
        return True, None

    def submit_job(self, capability: AICapability, inputs: Dict[str, Any]) -> Dict[str, Any]:
        return {"status": "queued", "provider": "musetalk"}

    def track_progress(self, job_id: str) -> Dict[str, Any]:
        return {"status": "running", "progress": 0}
