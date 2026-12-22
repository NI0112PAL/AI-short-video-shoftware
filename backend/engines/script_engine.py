import re
import json
import logging
from typing import Dict, Any, List
from backend.config import OLLAMA_URL, OLLAMA_MODEL

logger = logging.getLogger("script_engine")

class ScriptEngine:
    """
    Script Engine implementing:
    - Mode A: Offline deterministic template generation (No AI model download needed)
    - Mode B: Ollama local AI generation (with safe fallback to Mode A)
    """

    TEMPLATES = {
        "en": {
            "Cinematic": [
                {
                    "hook": "What if everything you thought you knew about {topic} was about to change?",
                    "body": [
                        "Beneath the surface of {topic} lies a reality that few ever take the time to notice.",
                        "Every moment is defined by small, silent revolutions that reshape our entire perspective.",
                        "When you look closer, the ordinary dissolves into pure wonder."
                    ],
                    "cta": "Stay curious. Subscribe for more eye-opening insights."
                },
                {
                    "hook": "Stop scrolling: this truth about {topic} will blow your mind.",
                    "body": [
                        "Most people view {topic} from the outside without understanding the core mechanics.",
                        "Across history, breakthroughs happened when someone dared to ask the impossible question.",
                        "Now, the future of {topic} is unfolding right before our eyes."
                    ],
                    "cta": "Drop your thoughts in the comments and follow for daily gems."
                }
            ],
            "Educational": [
                {
                    "hook": "Here is how {topic} actually works in 30 seconds.",
                    "body": [
                        "Rule number one: {topic} is governed by three fundamental principles.",
                        "Second: the environment dictates how these variables interact over time.",
                        "Third: mastering these basics unlocks exponential advantages."
                    ],
                    "cta": "Save this short so you never forget these key steps."
                }
            ],
            "Motivational": [
                {
                    "hook": "If you are struggling with {topic}, listen to this today.",
                    "body": [
                        "The distance between where you are and where you want to be is paved with consistent effort.",
                        "Mastering {topic} does not require luck. It demands discipline and patience.",
                        "Every expert was once a beginner who refused to quit."
                    ],
                    "cta": "Share this with someone who needs this reminder today."
                },
                {
                    "hook": "Most people quit on {topic} right before the breakthrough.",
                    "body": [
                        "Silence the doubt and focus on taking one small action on {topic} every single day.",
                        "Consistency beats intensity when nobody else is watching.",
                        "Six months of focused effort can completely rewrite your story."
                    ],
                    "cta": "Save this video and come back when you feel like stopping."
                }
            ],
            "Tech Story": [
                {
                    "hook": "How {topic} is quietly rewriting the rules of technology.",
                    "body": [
                        "Just a few years ago, building anything around {topic} felt almost impossible.",
                        "Today, smart automation and rapid iteration let a single creator outperform entire teams.",
                        "The winners in {topic} are those who adopt these tools before everyone else catches on."
                    ],
                    "cta": "Follow for more cutting-edge tech breakdowns every day."
                }
            ],
            "Documentary": [
                {
                    "hook": "The untold story behind {topic} starts in an unexpected place.",
                    "body": [
                        "Archival records reveal that {topic} faced relentless skepticism from the very beginning.",
                        "Through decades of quiet experimentation, a small group reshaped an entire field.",
                        "What remains today is a lasting reminder of how ideas outlive their critics."
                    ],
                    "cta": "Subscribe for more untold stories from history and science."
                }
            ]
        },
        "hi": {
            "Cinematic": [
                {
                    "hook": "क्या आप जानते हैं कि {topic} के पीछे की असली कहानी क्या है?",
                    "body": [
                        "{topic} को लेकर जो हम बाहर से देखते हैं, असलियत उससे कहीं ज्यादा गहरी और दिलचस्प है।",
                        "इतिहास गवाह है कि जब भी किसी ने नई सोच अपनाई, पूरी दुनिया का नजरिया बदल गया।",
                        "आज {topic} हमारे जीवन को एक नए मोड़ पर ले जा रहा है।"
                    ],
                    "cta": "ऐसे ही दिलचस्प रहस्यों के लिए अभी फॉलो और सब्सक्राइब करें।"
                }
            ],
            "Educational": [
                {
                    "hook": "{topic} को सिर्फ 30 सेकंड में समझें।",
                    "body": [
                        "सबसे पहली बात: {topic} की नींव तीन बुनियादी नियमों पर टिकी है।",
                        "दूसरा: सही तरीके से अभ्यास करने पर आप इसमें तेजी से माहिर हो सकते हैं।",
                        "तीसरा: छोटी-छोटी सावधानियां आपको बड़ी गलतियों से बचाती हैं।"
                    ],
                    "cta": "इस वीडियो को लाइक करें और अपने दोस्तों के साथ शेयर करें।"
                }
            ],
            "Motivational": [
                {
                    "hook": "अगर आप {topic} में सफल होना चाहते हैं, तो यह बात याद रखें।",
                    "body": [
                        "सफलता किसी इत्तेफाक से नहीं, बल्कि रोज़ की कड़ी मेहनत और लगन से मिलती है।",
                        "{topic} में महारत हासिल करना आसान नहीं, लेकिन नामुमकिन भी नहीं है।",
                        "हर बड़ा उस्ताद कभी एक ऐसा नौसिखिया था जिसने कभी हार नहीं मानी।"
                    ],
                    "cta": "अगर बात दिल को छुई हो तो सब्सक्राइब ज़रूर करें।"
                }
            ]
        }
    }

    @classmethod
    def generate_offline_script(
        cls,
        topic: str,
        language: str = "en",
        style: str = "Cinematic",
        scene_count: int = 4,
        variation_seed: int | None = None
    ) -> Dict[str, Any]:
        """Mode A: Deterministic offline template generation."""
        topic_clean = topic.strip() if topic.strip() else ("the universe" if language == "en" else "ब्रह्मांड")
        lang_key = "hi" if language.lower() in ["hi", "hindi"] else "en"
        style_key = style if style in cls.TEMPLATES[lang_key] else "Cinematic"

        templates = cls.TEMPLATES[lang_key][style_key]
        seed_val = (abs(hash(topic_clean)) + (variation_seed or 0))
        chosen = templates[seed_val % len(templates)]

        hook = chosen["hook"].format(topic=topic_clean)
        body = [b.format(topic=topic_clean) for b in chosen["body"]]
        cta = chosen["cta"].format(topic=topic_clean)

        # Assemble into scene count
        scenes = []
        scenes.append({
            "scene_number": 1,
            "dialogue": hook,
            "visual_prompt": f"Dramatic cinematic opening about {topic_clean}, epic lighting, 8k resolution",
            "camera_movement": "slow_zoom",
            "transition": "fade"
        })

        # Distribute body
        needed_body = max(1, scene_count - 2)
        for i in range(needed_body):
            text = body[i % len(body)]
            scenes.append({
                "scene_number": len(scenes) + 1,
                "dialogue": text,
                "visual_prompt": f"Visual breakdown of {topic_clean}, modern high-tech aesthetic, scene {i+1}",
                "camera_movement": "pan_left" if i % 2 == 0 else "pan_right",
                "transition": "wipe" if i % 2 == 0 else "fade"
            })

        # Add CTA scene
        scenes.append({
            "scene_number": len(scenes) + 1,
            "dialogue": cta,
            "visual_prompt": f"Inspiring outro call to action for {topic_clean}, glowing cinematic background",
            "camera_movement": "zoom_out",
            "transition": "fade"
        })

        full_script = f"{hook} " + " ".join([s["dialogue"] for s in scenes[1:-1]]) + f" {cta}"

        return {
            "mode": "template_offline",
            "topic": topic_clean,
            "language": lang_key,
            "style": style_key,
            "hook": hook,
            "cta": cta,
            "full_script": full_script,
            "scenes": scenes
        }

    @classmethod
    def generate_script_with_ollama(
        cls,
        topic: str,
        language: str = "en",
        style: str = "Cinematic",
        scene_count: int = 4
    ) -> Dict[str, Any]:
        """Mode B: Ollama AI generation with automatic fallback to Mode A."""
        import requests
        system_prompt = (
            f"You are an expert viral video shorts scriptwriter. Create a {scene_count}-scene short script "
            f"in {language} for topic '{topic}' with style '{style}'. "
            "Output strictly valid JSON with keys: hook, cta, full_script, and scenes (array of objects with scene_number, dialogue, visual_prompt, camera_movement, transition)."
        )

        try:
            resp = requests.post(
                f"{OLLAMA_URL}/api/generate",
                json={
                    "model": OLLAMA_MODEL,
                    "prompt": system_prompt,
                    "format": "json",
                    "stream": False
                },
                timeout=12.0
            )
            if resp.status_code == 200:
                data = resp.json()
                parsed = json.loads(data.get("response", "{}"))
                if "scenes" in parsed and len(parsed["scenes"]) > 0:
                    parsed["mode"] = "ollama_ai"
                    return parsed
        except Exception as e:
            logger.info(f"Ollama generation unavailable or timed out ({e}). Falling back to Mode A.")

        # Safe fallback
        return cls.generate_offline_script(topic, language, style, scene_count)
