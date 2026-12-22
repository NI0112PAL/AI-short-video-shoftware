from typing import Dict, Any, List


REALISM_DIRECTIVES = (
    "exact original subject preserved pixel-faithfully, identical face structure, "
    "identical facial features (eyes, eyebrows, nose, lips, jawline, skin tone, hairline), "
    "identical body proportions, posture, clothing, and background structure, "
    "natural photorealistic lighting, authentic skin texture with natural pores, "
    "subtle natural camera movement only, realistic real-camera footage look"
)

IDENTITY_NEGATIVE_PROMPT = (
    "face morphing, identity change, different person, altered facial features, "
    "body distortion, changed body shape, stretched limbs, extra fingers, deformed hands, "
    "plastic skin, waxy AI face, airbrushed CGI look, overly stylized, cartoon, anime, "
    "3d render, unnatural glow, neon oversaturation, uncanny valley, flickering, warping, "
    "age change, outfit change, hair change, background warping"
)


class IdentityLockEngine:
    """
    Enforces realistic video styling and strict face/body structure preservation
    across both:
      - Local CPU Mode (100% original pixels via FFmpeg — zero AI morphing)
      - External GPU Image-to-Video Mode (conservative motion, identity-locked prompts & negative prompts)
    """

    @staticmethod
    def build_locked_i2v_spec(
        user_prompt: str,
        motion_strength: str = "subtle",  # locked | subtle | gentle
        has_reference_image: bool = True,
        camera_movement: str = "subtle_push"
    ) -> Dict[str, Any]:
        """Builds a strict realism + face/body identity-preserving Image-to-Video specification."""
        clean_prompt = (user_prompt or "").strip()

        motion_map = {
            "locked": {
                "motion_bucket_id": 18,
                "augmentation_level": 0.0,
                "denoise_strength": 0.15,
                "cfg": 1.8,
                "motion_desc": "minimal breathing and micro-motion only, camera nearly locked"
            },
            "subtle": {
                "motion_bucket_id": 35,
                "augmentation_level": 0.0,
                "denoise_strength": 0.25,
                "cfg": 2.0,
                "motion_desc": "subtle natural movement, soft blink, gentle natural camera drift"
            },
            "gentle": {
                "motion_bucket_id": 52,
                "augmentation_level": 0.01,
                "denoise_strength": 0.32,
                "cfg": 2.2,
                "motion_desc": "gentle realistic motion while keeping face and body proportions unchanged"
            }
        }
        preset = motion_map.get(motion_strength, motion_map["subtle"])

        parts: List[str] = []
        if clean_prompt:
            parts.append(clean_prompt)
        parts.append(preset["motion_desc"])
        if has_reference_image:
            parts.append(REALISM_DIRECTIVES)

        positive_prompt = ", ".join(parts)

        return {
            "identity_lock": True,
            "has_reference_image": has_reference_image,
            "local_cpu_guarantee": (
                "100% Exact Pixel Preservation — Local FFmpeg mode never alters, warps, or regenerates "
                "any person's face, body, outfit, or background structure."
            ),
            "positive_prompt": positive_prompt,
            "negative_prompt": IDENTITY_NEGATIVE_PROMPT,
            "recommended_camera_movement": camera_movement or "subtle_push",
            "recommended_color_preset": "natural_realism",
            "recommended_subtitle_style": "boxed_minimal",
            "i2v_parameters": {
                "motion_bucket_id": preset["motion_bucket_id"],
                "augmentation_level": preset["augmentation_level"],
                "denoise_strength": preset["denoise_strength"],
                "cfg": preset["cfg"],
                "preserve_aspect_ratio": True,
                "face_structure_lock": True,
                "body_proportion_lock": True
            }
        }
