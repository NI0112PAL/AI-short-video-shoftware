from typing import Dict, Any, List

PRODUCTION_TEMPLATES: Dict[str, Dict[str, Any]] = {
    "beauty_salon": {
        "id": "beauty_salon",
        "name": "Luxury Beauty Salon & Spa Promo",
        "category": "Commercial",
        "description": "Elegant showcase for hair, skin, and spa salons with warm aesthetic grading and relaxing background music.",
        "aspect_ratio": "9:16",
        "resolution": "720x1280",
        "style": "Cinematic",
        "subtitle_style": "classic_cinema",
        "color_preset": "warm_vintage",
        "bgm_track": "ambient_cinematic.wav",
        "speech_rate": 1.0,
        "scenes": [
            {
                "scene_number": 1,
                "duration_seconds": 6.0,
                "dialogue": "Experience the ultimate luxury self-care you truly deserve.",
                "visual_prompt": "Serene luxury salon interior with warm golden ambient lighting and plush decor",
                "camera_movement": "slow_zoom",
                "transition": "fade",
                "color_preset": "warm_vintage"
            },
            {
                "scene_number": 2,
                "duration_seconds": 8.0,
                "dialogue": "From revitalizing organic facials to precision styling by master artists.",
                "visual_prompt": "Close-up of premium aesthetic skincare treatment with natural botanical oils",
                "camera_movement": "pan_left",
                "transition": "dissolve",
                "color_preset": "warm_vintage"
            },
            {
                "scene_number": 3,
                "duration_seconds": 8.0,
                "dialogue": "Every detail is thoughtfully designed to rejuvenate your body and elevate your glow.",
                "visual_prompt": "Relaxing spa ambiance with soft candles, bamboo accents, and gentle water feature",
                "camera_movement": "pan_right",
                "transition": "fade",
                "color_preset": "warm_vintage"
            },
            {
                "scene_number": 4,
                "duration_seconds": 8.0,
                "dialogue": "Book your appointment today and step into pure rejuvenation.",
                "visual_prompt": "Elegant salon reception desk with welcome gift set and warm smile",
                "camera_movement": "zoom_out",
                "transition": "fade",
                "color_preset": "warm_vintage"
            }
        ]
    },
    "product_advertisement": {
        "id": "product_advertisement",
        "name": "Viral E-Commerce Product Spotlight",
        "category": "E-Commerce",
        "description": "High-energy product ad with bold social media captions, dynamic zooms, and punchy call to action.",
        "aspect_ratio": "9:16",
        "resolution": "720x1280",
        "style": "Tech Story",
        "subtitle_style": "social_bold",
        "color_preset": "cinematic_teal_orange",
        "bgm_track": "upbeat_corporate.wav",
        "speech_rate": 1.05,
        "scenes": [
            {
                "scene_number": 1,
                "duration_seconds": 5.0,
                "dialogue": "Stop settling for ordinary. This changes the game completely.",
                "visual_prompt": "Hero dramatic product unboxing reveal with studio rim lighting and reflections",
                "camera_movement": "slow_zoom",
                "transition": "wipe",
                "color_preset": "cinematic_teal_orange"
            },
            {
                "scene_number": 2,
                "duration_seconds": 8.0,
                "dialogue": "Engineered with precision aerospace materials for unmatched durability and performance.",
                "visual_prompt": "Macro details of sleek industrial design, brushed metal finish and high-tech parts",
                "camera_movement": "pan_left",
                "transition": "slide",
                "color_preset": "cinematic_teal_orange"
            },
            {
                "scene_number": 3,
                "duration_seconds": 8.0,
                "dialogue": "Loved by over fifty thousand creators worldwide who demand perfection.",
                "visual_prompt": "Lifestyle demonstration of happy customer effortlessly using the product outdoors",
                "camera_movement": "pan_right",
                "transition": "fade",
                "color_preset": "cinematic_teal_orange"
            },
            {
                "scene_number": 4,
                "duration_seconds": 7.0,
                "dialogue": "Tap the link below to claim your exclusive twenty percent launch discount.",
                "visual_prompt": "Striking call to action graphic with discount badge and limited-stock alert",
                "camera_movement": "zoom_out",
                "transition": "fade",
                "color_preset": "cinematic_teal_orange"
            }
        ]
    },
    "educational_shorts": {
        "id": "educational_shorts",
        "name": "Fast-Paced Educational Fact Short",
        "category": "Education",
        "description": "Quick-hit factual video short designed for maximum retention on YouTube Shorts and TikTok.",
        "aspect_ratio": "9:16",
        "resolution": "720x1280",
        "style": "Educational",
        "subtitle_style": "neon_highlight",
        "color_preset": "cyberpunk_neon",
        "bgm_track": "ambient_cinematic.wav",
        "speech_rate": 1.0,
        "scenes": [
            {
                "scene_number": 1,
                "duration_seconds": 5.0,
                "dialogue": "Did you know this mind-blowing truth about our solar system?",
                "visual_prompt": "Vast galactic nebula with deep cosmos and glowing swirling celestial stars",
                "camera_movement": "slow_zoom",
                "transition": "fade",
                "color_preset": "cyberpunk_neon"
            },
            {
                "scene_number": 2,
                "duration_seconds": 8.0,
                "dialogue": "One day on Venus is actually longer than one entire year on Venus.",
                "visual_prompt": "Golden atmospheric planet rotating in reverse against pitch black deep space",
                "camera_movement": "pan_left",
                "transition": "wipe",
                "color_preset": "cyberpunk_neon"
            },
            {
                "scene_number": 3,
                "duration_seconds": 8.0,
                "dialogue": "Because it spins so slowly, it takes two hundred and forty-three Earth days to rotate once.",
                "visual_prompt": "3D astronomical simulation showing planetary orbits and speed trajectories",
                "camera_movement": "pan_right",
                "transition": "slide",
                "color_preset": "cyberpunk_neon"
            },
            {
                "scene_number": 4,
                "duration_seconds": 6.0,
                "dialogue": "Hit subscribe for daily science facts that will blow your mind.",
                "visual_prompt": "Futuristic digital dashboard with glowing subscribe button and science badge",
                "camera_movement": "zoom_out",
                "transition": "fade",
                "color_preset": "cyberpunk_neon"
            }
        ]
    },
    "motivational_video": {
        "id": "motivational_video",
        "name": "High-Impact Discipline & Motivation",
        "category": "Lifestyle",
        "description": "Deep atmospheric motivational clip with high contrast monochrome grading.",
        "aspect_ratio": "9:16",
        "resolution": "720x1280",
        "style": "Motivational",
        "subtitle_style": "social_bold",
        "color_preset": "moody_monochrome",
        "bgm_track": "ambient_cinematic.wav",
        "speech_rate": 0.95,
        "scenes": [
            {
                "scene_number": 1,
                "duration_seconds": 6.0,
                "dialogue": "The hardest step is always the step that nobody else will ever see.",
                "visual_prompt": "Solitary athlete tying shoelaces at 5 AM under moody foggy streetlights",
                "camera_movement": "slow_zoom",
                "transition": "fade",
                "color_preset": "moody_monochrome"
            },
            {
                "scene_number": 2,
                "duration_seconds": 9.0,
                "dialogue": "When motivation fades, discipline takes the wheel and refuses to quit.",
                "visual_prompt": "Intense focused workout in raw industrial gym, sweat and heavy iron weights",
                "camera_movement": "pan_left",
                "transition": "fade",
                "color_preset": "moody_monochrome"
            },
            {
                "scene_number": 3,
                "duration_seconds": 9.0,
                "dialogue": "Champions are built in the dark long before the spotlight ever turns on.",
                "visual_prompt": "Silhouette running into the sunrise at the summit of a rugged mountain peak",
                "camera_movement": "pan_right",
                "transition": "fade",
                "color_preset": "moody_monochrome"
            },
            {
                "scene_number": 4,
                "duration_seconds": 6.0,
                "dialogue": "Share this with someone who needs strength today. Keep pushing.",
                "visual_prompt": "Cinematic text outro with glowing motivational insignia and embers",
                "camera_movement": "zoom_out",
                "transition": "fade",
                "color_preset": "moody_monochrome"
            }
        ]
    },
    "business_introduction": {
        "id": "business_introduction",
        "name": "Modern Business & Agency Introduction",
        "category": "Corporate",
        "description": "Professional 16:9 widescreen or 9:16 vertical pitch for digital agencies, consulting, or startups.",
        "aspect_ratio": "16:9",
        "resolution": "1280x720",
        "style": "Cinematic",
        "subtitle_style": "boxed_minimal",
        "color_preset": "none",
        "bgm_track": "upbeat_corporate.wav",
        "speech_rate": 1.0,
        "scenes": [
            {
                "scene_number": 1,
                "duration_seconds": 7.0,
                "dialogue": "We help forward-thinking brands scale customer acquisition with AI automation.",
                "visual_prompt": "Modern architectural glass corporate tower in skyline at bright morning dawn",
                "camera_movement": "slow_zoom",
                "transition": "fade",
                "color_preset": "none"
            },
            {
                "scene_number": 2,
                "duration_seconds": 8.0,
                "dialogue": "Our predictive systems streamline marketing pipelines and eliminate guesswork.",
                "visual_prompt": "Collaborative tech team analyzing real-time exponential growth metrics on wall display",
                "camera_movement": "pan_left",
                "transition": "fade",
                "color_preset": "none"
            },
            {
                "scene_number": 3,
                "duration_seconds": 8.0,
                "dialogue": "Schedule a fifteen-minute strategic demo to unlock your company's full potential.",
                "visual_prompt": "Polished conference boardroom with calendar reservation portal on laptop screen",
                "camera_movement": "zoom_out",
                "transition": "fade",
                "color_preset": "none"
            }
        ]
    },
    "youtube_shorts_viral": {
        "id": "youtube_shorts_viral",
        "name": "YouTube Shorts Viral Storyteller",
        "category": "Social Media",
        "description": "Classic viral YouTube Shorts structure: instant 3-second hook, fast pacing, bold yellow subtitles.",
        "aspect_ratio": "9:16",
        "resolution": "720x1280",
        "style": "Cinematic",
        "subtitle_style": "social_bold",
        "color_preset": "cinematic_teal_orange",
        "bgm_track": "ambient_cinematic.wav",
        "speech_rate": 1.1,
        "scenes": [
            {
                "scene_number": 1,
                "duration_seconds": 4.0,
                "dialogue": "Never ignore this secret rule of psychology.",
                "visual_prompt": "Dramatic close-up of clockwork gears turning inside glowing human head silhouette",
                "camera_movement": "slow_zoom",
                "transition": "wipe",
                "color_preset": "cinematic_teal_orange"
            },
            {
                "scene_number": 2,
                "duration_seconds": 8.0,
                "dialogue": "People never remember what you told them; they only remember how you made them feel.",
                "visual_prompt": "Cinematic street scene with blurred neon bokeh and emotional character interaction",
                "camera_movement": "pan_left",
                "transition": "slide",
                "color_preset": "cinematic_teal_orange"
            },
            {
                "scene_number": 3,
                "duration_seconds": 8.0,
                "dialogue": "Master this single principle and every conversation you have will transform.",
                "visual_prompt": "Confident speaker on stage with enthusiastic audience applaud in background",
                "camera_movement": "pan_right",
                "transition": "fade",
                "color_preset": "cinematic_teal_orange"
            },
            {
                "scene_number": 4,
                "duration_seconds": 5.0,
                "dialogue": "Follow for more daily psychology masterclasses.",
                "visual_prompt": "Eye-catching glowing follow badge with like, share, and notification bell icons",
                "camera_movement": "zoom_out",
                "transition": "fade",
                "color_preset": "cinematic_teal_orange"
            }
        ]
    },
    "instagram_reels_lifestyle": {
        "id": "instagram_reels_lifestyle",
        "name": "Instagram Reels Lifestyle & Travel",
        "category": "Social Media",
        "description": "Aesthetic warm visual transitions ideal for travel vlogs, cafes, and day-in-the-life reels.",
        "aspect_ratio": "9:16",
        "resolution": "720x1280",
        "style": "Cinematic",
        "subtitle_style": "classic_cinema",
        "color_preset": "warm_vintage",
        "bgm_track": "ambient_cinematic.wav",
        "speech_rate": 0.95,
        "scenes": [
            {
                "scene_number": 1,
                "duration_seconds": 6.0,
                "dialogue": "Waking up in places where the world slows down to a whisper.",
                "visual_prompt": "Sunlight streaming through sheer white curtains overlooking Mediterranean turquoise sea",
                "camera_movement": "slow_zoom",
                "transition": "fade",
                "color_preset": "warm_vintage"
            },
            {
                "scene_number": 2,
                "duration_seconds": 8.0,
                "dialogue": "Fresh artisanal coffee and quiet mornings with nowhere you have to rush to.",
                "visual_prompt": "Artisanal latte art poured on rustic wooden cafe table beside journal and flowers",
                "camera_movement": "pan_left",
                "transition": "dissolve",
                "color_preset": "warm_vintage"
            },
            {
                "scene_number": 3,
                "duration_seconds": 6.0,
                "dialogue": "Save this reel for your next weekend escape inspiration.",
                "visual_prompt": "Golden hour coastal promenade with palm trees and gentle ocean waves",
                "camera_movement": "zoom_out",
                "transition": "fade",
                "color_preset": "warm_vintage"
            }
        ]
    },
    "talking_avatar_pitch": {
        "id": "talking_avatar_pitch",
        "name": "AI Presenter Pitch & Announcement",
        "category": "Avatar",
        "description": "Structured talking avatar presenter template with explicit consent authorization protocol.",
        "aspect_ratio": "9:16",
        "resolution": "720x1280",
        "style": "Cinematic",
        "subtitle_style": "social_bold",
        "color_preset": "none",
        "bgm_track": "upbeat_corporate.wav",
        "speech_rate": 1.0,
        "scenes": [
            {
                "scene_number": 1,
                "duration_seconds": 6.0,
                "dialogue": "Hello and welcome! I am your AI studio presenter with exciting news.",
                "visual_prompt": "Professional virtual news studio anchor desk with modern neon cyan glass branding",
                "camera_movement": "static",
                "transition": "fade",
                "color_preset": "none"
            },
            {
                "scene_number": 2,
                "duration_seconds": 8.0,
                "dialogue": "Today we are officially launching version two of AI Shorts Studio.",
                "visual_prompt": "Studio digital screen displaying software interface and viral metrics charts",
                "camera_movement": "static",
                "transition": "fade",
                "color_preset": "none"
            },
            {
                "scene_number": 3,
                "duration_seconds": 6.0,
                "dialogue": "Try creating your next viral video short completely for free.",
                "visual_prompt": "Presenter smiling warmly with download link and verified creator seal",
                "camera_movement": "static",
                "transition": "fade",
                "color_preset": "none"
            }
        ]
    }
}

class TemplatesEngine:
    @staticmethod
    def list_templates() -> List[Dict[str, Any]]:
        return [
            {
                "id": t["id"],
                "name": t["name"],
                "category": t["category"],
                "description": t["description"],
                "aspect_ratio": t["aspect_ratio"],
                "resolution": t.get("resolution", "720x1280"),
                "duration": int(round(sum(s.get("duration_seconds", 5.0) for s in t["scenes"]))),
                "speech_rate": t.get("speech_rate", 1.0),
                "subtitle_style": t.get("subtitle_style", "social_bold"),
                "style": t["style"],
                "scene_count": len(t["scenes"]),
                "default_style": t["style"],
                "color_preset": t["color_preset"],
                "bgm_track": t["bgm_track"],
                "scenes": t["scenes"]
            }
            for t in PRODUCTION_TEMPLATES.values()
        ]

    @staticmethod
    def get_template(template_id: str) -> Dict[str, Any]:
        return PRODUCTION_TEMPLATES.get(template_id, PRODUCTION_TEMPLATES["product_advertisement"])
