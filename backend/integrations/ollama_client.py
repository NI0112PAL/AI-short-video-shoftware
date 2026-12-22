import requests
from typing import Dict, Any, List, Optional
from backend.config import OLLAMA_URL, OLLAMA_MODEL

class OllamaClient:
    @staticmethod
    def is_available() -> bool:
        try:
            r = requests.get(f"{OLLAMA_URL}/api/tags", timeout=2.0)
            return r.status_code == 200
        except Exception:
            return False

    @staticmethod
    def list_models() -> List[str]:
        try:
            r = requests.get(f"{OLLAMA_URL}/api/tags", timeout=2.0)
            if r.status_code == 200:
                return [m.get("name", "") for m in r.json().get("models", [])]
        except Exception:
            pass
        return []

    @staticmethod
    def generate_completion(prompt: str, model: Optional[str] = None) -> Dict[str, Any]:
        target_model = model or OLLAMA_MODEL
        try:
            r = requests.post(
                f"{OLLAMA_URL}/api/generate",
                json={
                    "model": target_model,
                    "prompt": prompt,
                    "stream": False
                },
                timeout=15.0
            )
            if r.status_code == 200:
                return {
                    "success": True,
                    "response": r.json().get("response", ""),
                    "model": target_model
                }
            return {
                "success": False,
                "error": f"Ollama HTTP {r.status_code}: {r.text}"
            }
        except Exception as e:
            return {
                "success": False,
                "error": f"Failed to connect to Ollama at {OLLAMA_URL}: {str(e)}"
            }
