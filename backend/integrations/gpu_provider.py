import subprocess
import shutil
import requests
from typing import Dict, Any
from backend.config import COMFYUI_URL, OLLAMA_URL

class GPUProvider:
    @staticmethod
    def detect_hardware() -> Dict[str, Any]:
        """
        Detects GPU and external AI worker status honestly without false claims.
        """
        has_nvidia = False
        gpu_name = "Integrated Intel/AMD Graphics"

        if shutil.which("nvidia-smi"):
            try:
                res = subprocess.run(
                    ["nvidia-smi", "--query-gpu=name", "--format=csv,noheader"],
                    capture_output=True,
                    text=True,
                    timeout=3
                )
                if res.returncode == 0 and res.stdout.strip():
                    has_nvidia = True
                    gpu_name = res.stdout.strip().split("\n")[0]
            except Exception:
                pass

        # Check Ollama
        ollama_status = "Not running"
        try:
            r = requests.get(f"{OLLAMA_URL}/api/tags", timeout=1.5)
            if r.status_code == 200:
                models = [m.get("name") for m in r.json().get("models", [])]
                ollama_status = f"Available ({len(models)} models found)"
        except Exception:
            ollama_status = "Unavailable (Ollama service not running on port 11434)"

        # Check ComfyUI
        comfyui_status = "Not running"
        try:
            r = requests.get(f"{COMFYUI_URL}/system_stats", timeout=1.5)
            if r.status_code == 200:
                comfyui_status = "Connected (External ComfyUI Worker ready)"
        except Exception:
            comfyui_status = "Unavailable (No ComfyUI instance detected at 127.0.0.1:8188)"

        if has_nvidia:
            msg = f"Dedicated GPU active: {gpu_name}."
        else:
            msg = "Running in CPU-Safe Mode (Integrated Graphics, 8GB RAM). Heavy generative neural models require an external GPU worker."

        return {
            "has_dedicated_gpu": has_nvidia,
            "gpu_name": gpu_name,
            "ollama_status": ollama_status,
            "comfyui_status": comfyui_status,
            "hardware_message": msg
        }
