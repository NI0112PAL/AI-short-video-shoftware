import { getVoiceModelById, getMatchedGraphicsForVoice } from "./modelsCatalog";

export interface DetectedVoiceResult {
  voice_id: string;
  voice_name: string;
  category: string;
  category_label: string;
  gender: string;
  age_group: string;
  rate: number;
  pitch: number;
  matched_graphics_id: string;
  matched_graphics_name: string;
  spoken_text: string;
  reason: string;
  confidence: "high" | "medium" | "low";
}

const PREFIX_RULES: Array<[RegExp, string, string]> = [
  [/^(?:\[)?(?:senior\s*(?:citizen\s*)?female|old\s*woman|elder(?:ly)?\s*woman|grandmother|grandma|dadi(?:\s*ji)?|nani(?:\s*ji)?|budhiya|दादी(?:\s*जी)?|नानी(?:\s*जी)?|बुजुर्ग\s*महिला)(?:\])?\s*[:\-–]\s*/i, "model:senior_female", "Explicit Senior Female tag"],
  [/^(?:\[)?(?:senior\s*(?:citizen\s*)?male|senior\s*citizen|old\s*man|elder(?:ly)?\s*man|grandfather|grandpa|dada(?:\s*ji)?|nana(?:\s*ji)?|baba|guruvar|guruji|rishi|muni|buzurg|दादा(?:\s*जी)?|नाना(?:\s*जी)?|बाबा|गुरुवर|गुरुजी|ऋषि|बुजुर्ग)(?:\])?\s*[:\-–]\s*/i, "model:senior_male", "Explicit Senior Male tag"],
  [/^(?:\[)?(?:baby\s*girl|toddler\s*girl|nanhi\s*pari|chhoti\s*bachchi|बेबी\s*गर्ल|नन्ही\s*बच्ची|नन्ही\s*परी)(?:\])?\s*[:\-–]\s*/i, "model:baby_girl", "Explicit Baby Girl tag"],
  [/^(?:\[)?(?:female\s*child|girl\s*child|little\s*girl|young\s*girl|girl|bachchi|bachi|beti|gudiya|ladki|लड़की|छोटी\s*लड़की|बच्ची|बेटी|गुड़िया)(?:\])?\s*[:\-–]\s*/i, "model:female_child", "Explicit Female Child tag"],
  [/^(?:\[)?(?:male\s*child|boy\s*child|little\s*boy|young\s*boy|baby\s*boy|boy|bachcha|bacha|beta|balak|ladka|लड़का|छोटा\s*लड़का|बच्चा|बेटा|बालक)(?:\])?\s*[:\-–]\s*/i, "model:male_child", "Explicit Male Child tag"],
  [/^(?:\[)?(?:female|woman|lady|mother|maa|mummy|mata|rani|queen|wife|patni|didi|behen|mahila|aurat|narrator\s*female|माँ|माता|रानी|पत्नी|दीदी|बहन|महिला|औरत)(?:\])?\s*[:\-–]\s*/i, "model:female_host", "Explicit Female tag"],
  [/^(?:\[)?(?:male|man|father|papa|pita|king|raja|maharaj|husband|pati|bhai|narrator\s*male|पिता|राजा|महाराज|पति|भाई|पुरुष|आदमी)(?:\])?\s*[:\-–]\s*/i, "model:male_narrator", "Explicit Male tag"],
];

const KEYWORD_RULES: Array<[string, RegExp[], string]> = [
  ["model:senior_female", [/\bdadiji\b/i, /\bdadi\b/i, /\bnaniji\b/i, /\bnani\b/i, /\bbudhiya\b/i, /\bgrandmother\b/i, /\bgrandma\b/i, /\bold woman\b/i, /\belderly woman\b/i, /\bsenior woman\b/i, /दादी/, /नानी/, /बूढ़ी/, /बुजुर्ग महिला/], "Senior Citizen Female cue"],
  ["model:senior_male", [/\bdadaji\b/i, /\bdada\b/i, /\bnanaji\b/i, /\bnana\b/i, /\bbaba\b/i, /\bbudha\b/i, /\bguruvar\b/i, /\bguruji\b/i, /\brishi\b/i, /\bmuni\b/i, /\bbuzurg\b/i, /\bgrandfather\b/i, /\bgrandpa\b/i, /\bold man\b/i, /\belderly man\b/i, /\bsenior citizen\b/i, /\bsenior man\b/i, /दादा/, /नाना/, /बाबा/, /गुरुवर/, /गुरुजी/, /ऋषि/, /मुनि/, /बुजुर्ग/], "Senior Citizen Male cue"],
  ["model:female_child", [/\blittle girl\b/i, /\bbaby girl\b/i, /\byoung girl\b/i, /\bchhoti ladki\b/i, /\bgirl\b/i, /\bbachchi\b/i, /\bbachi\b/i, /\bbeti\b/i, /\bgudiya\b/i, /\bladki\b/i, /छोटी लड़की/, /लड़की/, /बच्ची/, /बेटी/, /गुड़िया/], "Female Child / Girl cue"],
  ["model:male_child", [/\blittle boy\b/i, /\bbaby boy\b/i, /\byoung boy\b/i, /\bchhota ladka\b/i, /\bboy\b/i, /\bbachcha\b/i, /\bbacha\b/i, /\bbeta\b/i, /\bbalak\b/i, /\bladka\b/i, /छोटा लड़का/, /लड़का/, /बच्चा/, /बेटा/, /बालक/], "Male Child / Boy cue"],
  ["model:female_host", [/\bmaa\b/i, /\bmother\b/i, /\bmummy\b/i, /\bmata\b/i, /\brani\b/i, /\bqueen\b/i, /\bdidi\b/i, /\bbehen\b/i, /\bwife\b/i, /\bpatni\b/i, /\bwoman\b/i, /\blady\b/i, /\bmahila\b/i, /\baurat\b/i, /\bbolti\b/i, /\bkarti\b/i, /\brahi hai\b/i, /\bgayi thi\b/i, /माँ/, /माता/, /रानी/, /दीदी/, /बहन/, /पत्नी/, /महिला/, /औरत/, /रही है/, /करती/, /गई थी/, /बोलती/], "Adult Female cue"],
  ["model:male_narrator", [/\bpita\b/i, /\bfather\b/i, /\bpapa\b/i, /\braja\b/i, /\bking\b/i, /\bmaharaj\b/i, /\bbhai\b/i, /\bhusband\b/i, /\bpati\b/i, /\bman\b/i, /\bgentleman\b/i, /\bpurush\b/i, /\baadmi\b/i, /\bbolta\b/i, /\bkarta\b/i, /\braha hai\b/i, /\bgaya tha\b/i, /पिता/, /राजा/, /महाराज/, /भाई/, /पति/, /पुरुष/, /आदमी/, /रहा है/, /करता/, /गया था/, /बोलता/], "Adult Male cue"],
];

function buildResult(voiceId: string, spokenText: string, reason: string, confidence: "high" | "medium" | "low"): DetectedVoiceResult {
  const vm = getVoiceModelById(voiceId) || getVoiceModelById("model:male_narrator")!;
  const gm = getMatchedGraphicsForVoice(vm.id);
  return {
    voice_id: vm.id,
    voice_name: vm.name,
    category: vm.category,
    category_label: vm.category_label,
    gender: vm.gender,
    age_group: vm.age_group,
    rate: vm.rate,
    pitch: vm.pitch,
    matched_graphics_id: gm.id,
    matched_graphics_name: gm.name,
    spoken_text: spokenText.trim(),
    reason,
    confidence,
  };
}

export function detectVoiceFromText(text: string, fallbackVoiceId = "model:male_narrator"): DetectedVoiceResult {
  const raw = (text || "").trim();
  if (!raw) return buildResult(fallbackVoiceId, "", "Empty text — default voice", "low");

  for (const [regex, voiceId, reason] of PREFIX_RULES) {
    const m = raw.match(regex);
    if (m) {
      const cleaned = raw.slice(m[0].length).trim() || raw;
      return buildResult(voiceId, cleaned, reason, "high");
    }
  }

  for (const [voiceId, patterns, reason] of KEYWORD_RULES) {
    for (const pat of patterns) {
      if (pat.test(raw)) {
        return buildResult(voiceId, raw, reason, "medium");
      }
    }
  }

  return buildResult(fallbackVoiceId, raw, "Neutral text — default narrator", "low");
}
