import re
from typing import Dict, Any, List, Tuple
from backend.engines.models_catalog import get_voice_model, get_matched_graphics_for_voice


# Explicit speaker prefix patterns (Priority 1): e.g. "[Dadaji]: ...", "Boy: ...", "Old Woman - ..."
PREFIX_RULES: List[Tuple[str, str, str]] = [
    (r"^(?:\[)?(?:senior\s*(?:citizen\s*)?female|old\s*woman|elder(?:ly)?\s*woman|grandmother|grandma|dadi(?:\s*ji)?|nani(?:\s*ji)?|budhiya|दादी(?:\s*जी)?|नानी(?:\s*जी)?|बुजुर्ग\s*महिला)(?:\])?\s*[:\-–]\s*", "model:senior_female", "Explicit Senior Female tag"),
    (r"^(?:\[)?(?:senior\s*(?:citizen\s*)?male|senior\s*citizen|old\s*man|elder(?:ly)?\s*man|grandfather|grandpa|dada(?:\s*ji)?|nana(?:\s*ji)?|baba|guruvar|guruji|rishi|muni|buzurg|दादा(?:\s*जी)?|नाना(?:\s*जी)?|बाबा|गुरुवर|गुरुजी|ऋषि|बुजुर्ग)(?:\])?\s*[:\-–]\s*", "model:senior_male", "Explicit Senior Male tag"),
    (r"^(?:\[)?(?:baby\s*girl|toddler\s*girl|nanhi\s*pari|chhoti\s*bachchi|बेबी\s*गर्ल|नन्ही\s*बच्ची|नन्ही\s*परी)(?:\])?\s*[:\-–]\s*", "model:baby_girl", "Explicit Baby Girl tag"),
    (r"^(?:\[)?(?:female\s*child|girl\s*child|little\s*girl|young\s*girl|girl|bachchi|bachi|beti|gudiya|ladki|लड़की|छोटी\s*लड़की|बच्ची|बेटी|गुड़िया)(?:\])?\s*[:\-–]\s*", "model:female_child", "Explicit Female Child tag"),
    (r"^(?:\[)?(?:male\s*child|boy\s*child|little\s*boy|young\s*boy|baby\s*boy|boy|bachcha|bacha|beta|balak|ladka|लड़का|छोटा\s*लड़का|बच्चा|बेटा|बालक)(?:\])?\s*[:\-–]\s*", "model:male_child", "Explicit Male Child tag"),
    (r"^(?:\[)?(?:female|woman|lady|mother|maa|mummy|mata|rani|queen|wife|patni|didi|behen|mahila|aurat|narrator\s*female|माँ|माता|रानी|पत्नी|दीदी|बहन|महिला|औरत)(?:\])?\s*[:\-–]\s*", "model:female_host", "Explicit Female tag"),
    (r"^(?:\[)?(?:male|man|father|papa|pita|king|raja|maharaj|husband|pati|bhai|narrator\s*male|पिता|राजा|महाराज|पति|भाई|पुरुष|आदमी)(?:\])?\s*[:\-–]\s*", "model:male_narrator", "Explicit Male tag"),
]

# Keyword heuristics inside dialogue/lyrics text (Priority 2)
KEYWORD_RULES: List[Tuple[str, List[str], str]] = [
    (
        "model:senior_female",
        [
            r"\bdadiji\b", r"\bdadi\b", r"\bnaniji\b", r"\bnani\b", r"\bbudhiya\b", r"\bbudhi\b",
            r"\bgrandmother\b", r"\bgrandma\b", r"\bold woman\b", r"\belderly woman\b", r"\bsenior woman\b",
            r"दादी", r"नानी", r"बूढ़ी", r"बुजुर्ग महिला"
        ],
        "Detected Senior Citizen Female cue"
    ),
    (
        "model:senior_male",
        [
            r"\bdadaji\b", r"\bdada\b", r"\bnanaji\b", r"\bnana\b", r"\bbaba\b", r"\bbudha\b", r"\bbudhe\b",
            r"\bguruvar\b", r"\bguruji\b", r"\brishi\b", r"\bmuni\b", r"\bbuzurg\b",
            r"\bgrandfather\b", r"\bgrandpa\b", r"\bold man\b", r"\belderly man\b", r"\bsenior citizen\b", r"\bsenior man\b",
            r"दादा", r"नाना", r"बाबा", r"गुरुवर", r"गुरुजी", r"ऋषि", r"मुनि", r"बुजुर्ग"
        ],
        "Detected Senior Citizen Male cue"
    ),
    (
        "model:female_child",
        [
            r"\blittle girl\b", r"\bbaby girl\b", r"\byoung girl\b", r"\bchhoti ladki\b", r"\bgirl\b",
            r"\bbachchi\b", r"\bbachi\b", r"\bbeti\b", r"\bgudiya\b", r"\bladki\b",
            r"छोटी लड़की", r"लड़की", r"बच्ची", r"बेटी", r"गुड़िया"
        ],
        "Detected Female Child / Girl cue"
    ),
    (
        "model:male_child",
        [
            r"\blittle boy\b", r"\bbaby boy\b", r"\byoung boy\b", r"\bchhota ladka\b", r"\bboy\b",
            r"\bbachcha\b", r"\bbacha\b", r"\bbeta\b", r"\bbalak\b", r"\bladka\b",
            r"छोटा लड़का", r"लड़का", r"बच्चा", r"बेटा", r"बालक"
        ],
        "Detected Male Child / Boy cue"
    ),
    (
        "model:female_host",
        [
            r"\bmaa\b", r"\bmother\b", r"\bmummy\b", r"\bmata\b", r"\brani\b", r"\bqueen\b",
            r"\bdidi\b", r"\bbehen\b", r"\bwife\b", r"\bpatni\b", r"\bwoman\b", r"\blady\b",
            r"\bmahila\b", r"\baurat\b", r"\bshe\b", r"\bher\b", r"\bbolti\b", r"\bkarti\b", r"\brahi hai\b", r"\bgayi thi\b",
            r"माँ", r"माता", r"रानी", r"दीदी", r"बहन", r"पत्नी", r"महिला", r"औरत", r"रही है", r"करती", r"गई थी", r"बोलती"
        ],
        "Detected Adult Female cue"
    ),
    (
        "model:male_narrator",
        [
            r"\bpita\b", r"\bfather\b", r"\bpapa\b", r"\braja\b", r"\bking\b", r"\bmaharaj\b",
            r"\bbhai\b", r"\bhusband\b", r"\bpati\b", r"\bman\b", r"\bgentleman\b", r"\bpurush\b", r"\baadmi\b",
            r"\bhe\b", r"\bhis\b", r"\bbolta\b", r"\bkarta\b", r"\braha hai\b", r"\bgaya tha\b",
            r"पिता", r"राजा", r"महाराज", r"भाई", r"पति", r"पुरुष", r"आदमी", r"रहा है", r"करता", r"गया था", r"बोलता"
        ],
        "Detected Adult Male cue"
    ),
]


def _build_result(voice_id: str, spoken_text: str, reason: str, confidence: str) -> Dict[str, Any]:
    vm = get_voice_model(voice_id) or get_voice_model("model:male_narrator")
    assert vm is not None
    gm = get_matched_graphics_for_voice(vm["id"])
    return {
        "voice_id": vm["id"],
        "voice_name": vm["name"],
        "category": vm["category"],
        "category_label": vm["category_label"],
        "gender": vm["gender"],
        "age_group": vm["age_group"],
        "rate": vm["rate"],
        "pitch": vm["pitch"],
        "matched_graphics_id": gm["id"],
        "matched_graphics_name": gm["name"],
        "spoken_text": spoken_text.strip(),
        "reason": reason,
        "confidence": confidence,
    }


def detect_voice_from_text(text: str, fallback_voice_id: str = "model:male_narrator") -> Dict[str, Any]:
    """
    Analyzes dialogue/lyrics text (English, Hindi Devanagari, and Hinglish) to automatically
    select the matching voice model: Adult Male, Adult Female, Male Child, Female Child,
    Senior Citizen Male, or Senior Citizen Female.
    """
    raw = (text or "").strip()
    if not raw:
        return _build_result(fallback_voice_id, "", "Empty text — default voice", "low")

    # 1. Explicit prefix speaker tag
    for pattern, voice_id, reason in PREFIX_RULES:
        m = re.match(pattern, raw, flags=re.IGNORECASE)
        if m:
            cleaned = raw[m.end():].strip() or raw
            return _build_result(voice_id, cleaned, reason, "high")

    # 2. Keyword cue matching (order favors most specific: senior -> child -> adult)
    lower = raw.lower()
    for voice_id, patterns, reason in KEYWORD_RULES:
        for pat in patterns:
            if re.search(pat, lower, flags=re.IGNORECASE) or re.search(pat, raw):
                return _build_result(voice_id, raw, reason, "medium")

    return _build_result(fallback_voice_id, raw, "Neutral text — default narrator", "low")
