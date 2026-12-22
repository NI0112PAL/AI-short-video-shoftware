import json
import requests
from typing import Dict, Any, Optional
from backend.config import COMFYUI_URL

class ComfyUIClient:
    def __init__(self, base_url: Optional[str] = None):
        self.base_url = (base_url or COMFYUI_URL).rstrip("/")

    def check_health(self) -> Dict[str, Any]:
        """Checks if the ComfyUI server is reachable and responsive."""
        try:
            r = requests.get(f"{self.base_url}/system_stats", timeout=2.0)
            if r.status_code == 200:
                stats = r.json()
                return {
                    "available": True,
                    "url": self.base_url,
                    "devices": stats.get("devices", []),
                    "status": "Online"
                }
        except Exception as e:
            return {
                "available": False,
                "url": self.base_url,
                "status": "Offline / Unreachable",
                "message": f"Could not reach ComfyUI worker: {str(e)}"
            }
        return {"available": False, "url": self.base_url, "status": "Offline"}

    def queue_prompt(self, workflow_dict: Dict[str, Any], client_id: str = "ai_shorts_studio") -> Dict[str, Any]:
        """Submits a workflow graph to ComfyUI's /prompt endpoint."""
        health = self.check_health()
        if not health["available"]:
            return {
                "success": False,
                "error": "ComfyUI worker is not running. Please start ComfyUI or run in CPU-Safe Mode.",
                "status": "Hardware unavailable"
            }

        try:
            payload = {"prompt": workflow_dict, "client_id": client_id}
            r = requests.post(f"{self.base_url}/prompt", json=payload, timeout=10.0)
            if r.status_code == 200:
                data = r.json()
                return {
                    "success": True,
                    "prompt_id": data.get("prompt_id"),
                    "number": data.get("number"),
                    "status": "Generating"
                }
            return {
                "success": False,
                "error": f"ComfyUI returned status {r.status_code}: {r.text}",
                "status": "Failed"
            }
        except Exception as e:
            return {
                "success": False,
                "error": f"Failed to submit workflow to ComfyUI: {str(e)}",
                "status": "Failed"
            }

    def get_history(self, prompt_id: str) -> Dict[str, Any]:
        """Polls execution history of a prompt."""
        try:
            r = requests.get(f"{self.base_url}/history/{prompt_id}", timeout=5.0)
            if r.status_code == 200:
                data = r.json()
                if prompt_id in data:
                    item = data[prompt_id]
                    return {
                        "completed": bool(item.get("outputs")),
                        "outputs": item.get("outputs", {}),
                        "status": "Completed" if item.get("outputs") else "Running"
                    }
            return {"completed": False, "status": "Running"}
        except Exception as e:
            return {"completed": False, "status": "Error", "error": str(e)}
