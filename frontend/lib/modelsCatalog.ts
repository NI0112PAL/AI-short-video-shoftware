export interface VoiceModelSpec {
  id: string;
  model_key: string;
  name: string;
  category: "male" | "female" | "male_child" | "female_child" | "senior_male" | "senior_female";
  category_label: string;
  gender: "Male" | "Female";
  age_group: "adult" | "child" | "senior";
  language: string;
  culture: string;
  rate: number;
  pitch: number;
  volume: number;
  description: string;
  matched_graphics_id: string;
  supports_hindi: boolean;
  engine: string;
  is_model: true;
}

export interface GraphicsModelSpec {
  id: string;
  name: string;
  category: string;
  description: string;
  color_preset: string;
  subtitle_style: string;
  camera_movement: string;
  transition: string;
  matched_voice_categories: string[];
  css_gradient: string;
}

export const VOICE_MODELS: VoiceModelSpec[] = [
  {
    id: "model:male_narrator",
    model_key: "male_narrator",
    name: "Aarav — Deep Male Narrator",
    category: "male",
    category_label: "Adult Male",
    gender: "Male",
    age_group: "adult",
    language: "hi",
    culture: "hi-IN",
    rate: 0.96,
    pitch: 0.88,
    volume: 100,
    description: "Deep storytelling voice for heritage, mythological, and dramatic shorts.",
    matched_graphics_id: "royal_heritage",
    supports_hindi: true,
    engine: "Studio Voice Model",
    is_model: true,
  },
  {
    id: "model:male_energetic",
    model_key: "male_energetic",
    name: "Rohan — Energetic Male Creator",
    category: "male",
    category_label: "Adult Male",
    gender: "Male",
    age_group: "adult",
    language: "en",
    culture: "en-US",
    rate: 1.08,
    pitch: 0.97,
    volume: 100,
    description: "Confident fast-paced voice for product ads, tech tips, and viral reels.",
    matched_graphics_id: "dynamic_commercial",
    supports_hindi: false,
    engine: "Studio Voice Model",
    is_model: true,
  },
  {
    id: "model:male_documentary",
    model_key: "male_documentary",
    name: "Vikram — Calm Male Documentary",
    category: "male",
    category_label: "Adult Male",
    gender: "Male",
    age_group: "adult",
    language: "en",
    culture: "en-US",
    rate: 0.94,
    pitch: 0.90,
    volume: 100,
    description: "Grounded, realistic documentary narration for true stories and explainers.",
    matched_graphics_id: "natural_realism",
    supports_hindi: false,
    engine: "Studio Voice Model",
    is_model: true,
  },
  {
    id: "model:female_host",
    model_key: "female_host",
    name: "Ananya — Warm Female Host",
    category: "female",
    category_label: "Adult Female",
    gender: "Female",
    age_group: "adult",
    language: "hi",
    culture: "hi-IN",
    rate: 1.00,
    pitch: 1.02,
    volume: 100,
    description: "Warm polished host voice for beauty, lifestyle, wellness, and brand stories.",
    matched_graphics_id: "soft_editorial",
    supports_hindi: true,
    engine: "Studio Voice Model",
    is_model: true,
  },
  {
    id: "model:female_storyteller",
    model_key: "female_storyteller",
    name: "Meera — Natural Female Storyteller",
    category: "female",
    category_label: "Adult Female",
    gender: "Female",
    age_group: "adult",
    language: "en",
    culture: "en-US",
    rate: 0.97,
    pitch: 1.00,
    volume: 100,
    description: "Clear authentic narration for realistic portraits, journals, and documentaries.",
    matched_graphics_id: "natural_realism",
    supports_hindi: false,
    engine: "Studio Voice Model",
    is_model: true,
  },
  {
    id: "model:female_presenter",
    model_key: "female_presenter",
    name: "Diya — Bright Female Presenter",
    category: "female",
    category_label: "Adult Female",
    gender: "Female",
    age_group: "adult",
    language: "en",
    culture: "en-US",
    rate: 1.06,
    pitch: 1.06,
    volume: 100,
    description: "Crisp upbeat presenter tuned for e-commerce, tutorials, and quick promos.",
    matched_graphics_id: "dynamic_commercial",
    supports_hindi: false,
    engine: "Studio Voice Model",
    is_model: true,
  },
  {
    id: "model:male_child",
    model_key: "male_child",
    name: "Kabir — Male Child (Boy)",
    category: "male_child",
    category_label: "Male Child",
    gender: "Male",
    age_group: "child",
    language: "hi",
    culture: "hi-IN",
    rate: 1.05,
    pitch: 1.28,
    volume: 100,
    description: "Playful bright boy voice tuned for kids stories, moral tales, and fun learning.",
    matched_graphics_id: "bright_storybook",
    supports_hindi: true,
    engine: "Studio Voice Model (Child)",
    is_model: true,
  },
  {
    id: "model:female_child",
    model_key: "female_child",
    name: "Aarya — Female Child (Girl)",
    category: "female_child",
    category_label: "Female Child",
    gender: "Female",
    age_group: "child",
    language: "hi",
    culture: "hi-IN",
    rate: 1.04,
    pitch: 1.35,
    volume: 100,
    description: "Cheerful gentle Indian girl voice ideal for bedtime stories, rhymes, and learning clips.",
    matched_graphics_id: "pastel_wonder",
    supports_hindi: true,
    engine: "Indian Hindi Neural (Child)",
    is_model: true,
  },
  {
    id: "model:baby_girl",
    model_key: "baby_girl",
    name: "Pari — Cute Baby Girl (Hindi)",
    category: "female_child",
    category_label: "Baby Girl",
    gender: "Female",
    age_group: "child",
    language: "hi",
    culture: "hi-IN",
    rate: 1.02,
    pitch: 1.48,
    volume: 100,
    description: "Sweet soft Indian baby girl voice tuned for cute kids rhymes, lullabies, and playful dialogues.",
    matched_graphics_id: "pastel_wonder",
    supports_hindi: true,
    engine: "Indian Hindi Neural (Baby Girl)",
    is_model: true,
  },
  {
    id: "model:senior_male",
    model_key: "senior_male",
    name: "Hari Prasad — Senior Citizen Male",
    category: "senior_male",
    category_label: "Senior Male",
    gender: "Male",
    age_group: "senior",
    language: "hi",
    culture: "hi-IN",
    rate: 0.84,
    pitch: 0.78,
    volume: 100,
    description: "Calm wise elderly male voice for grandfather, dada, guruvar, rishi, and senior roles.",
    matched_graphics_id: "royal_heritage",
    supports_hindi: true,
    engine: "Studio Voice Model (Senior)",
    is_model: true,
  },
  {
    id: "model:senior_female",
    model_key: "senior_female",
    name: "Savitri — Senior Citizen Female",
    category: "senior_female",
    category_label: "Senior Female",
    gender: "Female",
    age_group: "senior",
    language: "hi",
    culture: "hi-IN",
    rate: 0.85,
    pitch: 0.86,
    volume: 100,
    description: "Gentle wise elderly female voice for grandmother, dadi, nani, and senior female roles.",
    matched_graphics_id: "soft_editorial",
    supports_hindi: true,
    engine: "Studio Voice Model (Senior)",
    is_model: true,
  },
];

export const GRAPHICS_MODELS: GraphicsModelSpec[] = [
  {
    id: "natural_realism",
    name: "Natural Realism (DSLR)",
    category: "Realistic",
    description: "Authentic camera tone with gentle film texture — keeps real faces and bodies untouched.",
    color_preset: "natural_realism",
    subtitle_style: "boxed_minimal",
    camera_movement: "subtle_push",
    transition: "fade",
    matched_voice_categories: ["male", "female"],
    css_gradient: "linear-gradient(135deg, #10131a 0%, #232a38 55%, #121620 100%)",
  },
  {
    id: "royal_heritage",
    name: "Royal Heritage Cinema",
    category: "Heritage / Drama",
    description: "Warm crimson and antique gold grading for royal, historical, and mythological stories.",
    color_preset: "warm_vintage",
    subtitle_style: "classic_cinema",
    camera_movement: "subtle_push",
    transition: "dissolve",
    matched_voice_categories: ["male"],
    css_gradient: "linear-gradient(135deg, #1f0e10 0%, #5c2418 55%, #2a140e 100%)",
  },
  {
    id: "soft_editorial",
    name: "Soft Editorial Studio",
    category: "Lifestyle",
    description: "Clean daylight warmth with refined framing for beauty, wellness, and brand hosts.",
    color_preset: "soft_daylight",
    subtitle_style: "boxed_minimal",
    camera_movement: "subtle_push",
    transition: "fade",
    matched_voice_categories: ["female"],
    css_gradient: "linear-gradient(135deg, #1e1a22 0%, #483a4c 55%, #221c26 100%)",
  },
  {
    id: "dynamic_commercial",
    name: "Dynamic Commercial Pro",
    category: "Commercial",
    description: "Crisp contrast with bold captions and snappy transitions for ads and reels.",
    color_preset: "cinematic_teal_orange",
    subtitle_style: "social_bold",
    camera_movement: "slow_zoom",
    transition: "wipe",
    matched_voice_categories: ["male", "female"],
    css_gradient: "linear-gradient(135deg, #0b1824 0%, #164463 55%, #0d1d2a 100%)",
  },
  {
    id: "bright_storybook",
    name: "Bright Kids Storybook",
    category: "Kids (Boy)",
    description: "Warm sky-blue and golden amber style matched to Male Child storytelling.",
    color_preset: "soft_daylight",
    subtitle_style: "social_bold",
    camera_movement: "pan_right",
    transition: "slide",
    matched_voice_categories: ["male_child"],
    css_gradient: "linear-gradient(135deg, #0f2540 0%, #24639e 55%, #173a5e 100%)",
  },
  {
    id: "pastel_wonder",
    name: "Pastel Kids Wonder",
    category: "Kids (Girl)",
    description: "Gentle rose, lavender, and mint palette matched to Female Child tales and rhymes.",
    color_preset: "soft_daylight",
    subtitle_style: "boxed_minimal",
    camera_movement: "subtle_push",
    transition: "fade",
    matched_voice_categories: ["female_child"],
    css_gradient: "linear-gradient(135deg, #281632 0%, #6d3d78 55%, #341d42 100%)",
  },
];

export function getVoiceModelById(voiceId?: string): VoiceModelSpec | undefined {
  if (!voiceId) return undefined;
  return VOICE_MODELS.find((v) => v.id === voiceId);
}

export function getGraphicsModelById(graphicsId?: string): GraphicsModelSpec | undefined {
  if (!graphicsId) return undefined;
  return GRAPHICS_MODELS.find((g) => g.id === graphicsId);
}

export function getMatchedGraphicsForVoice(voiceId?: string): GraphicsModelSpec {
  const vm = getVoiceModelById(voiceId);
  if (vm) {
    const gm = getGraphicsModelById(vm.matched_graphics_id);
    if (gm) return gm;
  }
  return GRAPHICS_MODELS[0];
}
