import { Project, Scene, TemplatePreset, Voice, BulkBatch, AudioTrackItem } from "./types";
import { VOICE_MODELS, getMatchedGraphicsForVoice, getVoiceModelById } from "./modelsCatalog";

const PROJECTS_KEY = "ai_shorts_studio_projects_v1";
const SCENES_KEY = "ai_shorts_studio_scenes_v1";
const VOICES_KEY = "ai_shorts_studio_custom_voices_v1";
const BULK_KEY = "ai_shorts_studio_bulk_v1";

function uid(prefix = "id"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export const BUILTIN_TEMPLATES: TemplatePreset[] = [
  {
    id: "beauty_salon",
    name: "Luxury Beauty Salon & Spa Promo",
    category: "Commercial",
    description: "Warm natural grading for hair, skin, and spa salons with relaxing pacing.",
    aspect_ratio: "9:16",
    resolution: "720x1280",
    duration: 30,
    style: "Cinematic",
    default_style: "Cinematic",
    speech_rate: 1.0,
    subtitle_style: "classic_cinema",
    color_preset: "warm_vintage",
    bgm_track: "ambient_cinematic.wav",
    scene_count: 4,
    scenes: [
      { scene_number: 1, duration_seconds: 6, dialogue: "Experience the quiet luxury self-care you truly deserve.", visual_prompt: "Serene salon interior with warm natural ambient lighting", camera_movement: "subtle_push", transition: "fade", color_preset: "warm_vintage", crop_mode: "cover" },
      { scene_number: 2, duration_seconds: 8, dialogue: "From organic skincare treatments to precision styling by master artists.", visual_prompt: "Close-up aesthetic skincare treatment with natural lighting", camera_movement: "pan_left", transition: "dissolve", color_preset: "warm_vintage", crop_mode: "cover" },
      { scene_number: 3, duration_seconds: 8, dialogue: "Every detail is thoughtfully crafted to elevate your natural glow.", visual_prompt: "Relaxing spa ambiance with soft candles and clean minimal decor", camera_movement: "pan_right", transition: "fade", color_preset: "warm_vintage", crop_mode: "cover" },
      { scene_number: 4, duration_seconds: 8, dialogue: "Book your visit today and step into effortless confidence.", visual_prompt: "Welcoming reception desk with clean booking call to action", camera_movement: "zoom_out", transition: "fade", color_preset: "warm_vintage", crop_mode: "cover" },
    ],
  },
  {
    id: "product_advertisement",
    name: "Viral E-Commerce Product Spotlight",
    category: "E-Commerce",
    description: "Punchy product showcase with clear social captions and strong CTA.",
    aspect_ratio: "9:16",
    resolution: "720x1280",
    duration: 28,
    style: "Tech Story",
    default_style: "Tech Story",
    speech_rate: 1.05,
    subtitle_style: "social_bold",
    color_preset: "natural_realism",
    bgm_track: "upbeat_corporate.wav",
    scene_count: 4,
    scenes: [
      { scene_number: 1, duration_seconds: 5, dialogue: "Stop settling for ordinary. This changes everything.", visual_prompt: "Hero product reveal with clean studio natural rim light", camera_movement: "subtle_push", transition: "wipe", color_preset: "natural_realism", crop_mode: "cover" },
      { scene_number: 2, duration_seconds: 8, dialogue: "Built with precision materials for everyday reliability and style.", visual_prompt: "Macro close-up of authentic product craftsmanship and texture", camera_movement: "pan_left", transition: "slide", color_preset: "natural_realism", crop_mode: "cover" },
      { scene_number: 3, duration_seconds: 8, dialogue: "Trusted by thousands of creators who care about real quality.", visual_prompt: "Real-life outdoor handheld product usage shot", camera_movement: "pan_right", transition: "fade", color_preset: "natural_realism", crop_mode: "cover" },
      { scene_number: 4, duration_seconds: 7, dialogue: "Tap the link below to claim your launch offer today.", visual_prompt: "Clean minimal call to action card with offer highlight", camera_movement: "zoom_out", transition: "fade", color_preset: "natural_realism", crop_mode: "cover" },
    ],
  },
  {
    id: "educational_shorts",
    name: "Fast-Paced Educational Fact Short",
    category: "Education",
    description: "Quick factual short designed for maximum watch-time retention.",
    aspect_ratio: "9:16",
    resolution: "720x1280",
    duration: 27,
    style: "Educational",
    default_style: "Educational",
    speech_rate: 1.0,
    subtitle_style: "boxed_minimal",
    color_preset: "soft_daylight",
    bgm_track: "ambient_cinematic.wav",
    scene_count: 4,
    scenes: [
      { scene_number: 1, duration_seconds: 5, dialogue: "Did you know this surprising fact about our solar system?", visual_prompt: "Deep night sky and realistic astronomical horizon", camera_movement: "subtle_push", transition: "fade", color_preset: "soft_daylight", crop_mode: "cover" },
      { scene_number: 2, duration_seconds: 8, dialogue: "One day on Venus is actually longer than an entire year on Venus.", visual_prompt: "Realistic planetary rotation visual with clean lighting", camera_movement: "pan_left", transition: "wipe", color_preset: "soft_daylight", crop_mode: "cover" },
      { scene_number: 3, duration_seconds: 8, dialogue: "It takes 243 Earth days to spin once around its own axis.", visual_prompt: "Clean educational orbital diagram against dark backdrop", camera_movement: "pan_right", transition: "slide", color_preset: "soft_daylight", crop_mode: "cover" },
      { scene_number: 4, duration_seconds: 6, dialogue: "Follow for more clear, daily science explainers.", visual_prompt: "Minimal clean subscribe outro card", camera_movement: "zoom_out", transition: "fade", color_preset: "soft_daylight", crop_mode: "cover" },
    ],
  },
  {
    id: "motivational_video",
    name: "High-Impact Discipline & Motivation",
    category: "Lifestyle",
    description: "Moody monochrome pacing with strong hook and reflective message.",
    aspect_ratio: "9:16",
    resolution: "720x1280",
    duration: 30,
    style: "Motivational",
    default_style: "Motivational",
    speech_rate: 0.95,
    subtitle_style: "social_bold",
    color_preset: "moody_monochrome",
    bgm_track: "ambient_cinematic.wav",
    scene_count: 4,
    scenes: [
      { scene_number: 1, duration_seconds: 6, dialogue: "The hardest step is always the one nobody else sees.", visual_prompt: "Quiet morning preparation under realistic street lighting", camera_movement: "subtle_push", transition: "fade", color_preset: "moody_monochrome", crop_mode: "cover" },
      { scene_number: 2, duration_seconds: 9, dialogue: "When motivation fades, quiet discipline keeps you moving forward.", visual_prompt: "Focused realistic training atmosphere", camera_movement: "pan_left", transition: "fade", color_preset: "moody_monochrome", crop_mode: "cover" },
      { scene_number: 3, duration_seconds: 9, dialogue: "Consistency builds results long before the spotlight arrives.", visual_prompt: "Natural sunrise silhouette over mountain trail", camera_movement: "pan_right", transition: "fade", color_preset: "moody_monochrome", crop_mode: "cover" },
      { scene_number: 4, duration_seconds: 6, dialogue: "Save this reminder and keep going today.", visual_prompt: "Minimal monochrome quote outro", camera_movement: "zoom_out", transition: "fade", color_preset: "moody_monochrome", crop_mode: "cover" },
    ],
  },
  {
    id: "business_introduction",
    name: "Modern Business & Agency Introduction",
    category: "Corporate",
    description: "Clean 16:9 widescreen pitch for brands, agencies, and startups.",
    aspect_ratio: "16:9",
    resolution: "1280x720",
    duration: 23,
    style: "Cinematic",
    default_style: "Cinematic",
    speech_rate: 1.0,
    subtitle_style: "boxed_minimal",
    color_preset: "none",
    bgm_track: "upbeat_corporate.wav",
    scene_count: 3,
    scenes: [
      { scene_number: 1, duration_seconds: 7, dialogue: "We help modern teams turn ideas into polished video content fast.", visual_prompt: "Modern architectural office at morning daylight", camera_movement: "subtle_push", transition: "fade", color_preset: "none", crop_mode: "cover" },
      { scene_number: 2, duration_seconds: 8, dialogue: "Smart workflows eliminate guesswork and keep quality consistent.", visual_prompt: "Team reviewing clean creative storyboard in natural studio", camera_movement: "pan_left", transition: "fade", color_preset: "none", crop_mode: "cover" },
      { scene_number: 3, duration_seconds: 8, dialogue: "Book a quick demo to see how your team can publish daily.", visual_prompt: "Minimal corporate contact and call to action slide", camera_movement: "zoom_out", transition: "fade", color_preset: "none", crop_mode: "cover" },
    ],
  },
  {
    id: "youtube_shorts_viral",
    name: "YouTube Shorts Viral Storyteller",
    category: "Social Media",
    description: "Instant 3-second hook, fast pacing, bold captions for high retention.",
    aspect_ratio: "9:16",
    resolution: "720x1280",
    duration: 25,
    style: "Cinematic",
    default_style: "Cinematic",
    speech_rate: 1.1,
    subtitle_style: "social_bold",
    color_preset: "natural_realism",
    bgm_track: "ambient_cinematic.wav",
    scene_count: 4,
    scenes: [
      { scene_number: 1, duration_seconds: 4, dialogue: "Never ignore this simple rule of human psychology.", visual_prompt: "Realistic dramatic close-up lighting portrait framing", camera_movement: "subtle_push", transition: "wipe", color_preset: "natural_realism", crop_mode: "cover" },
      { scene_number: 2, duration_seconds: 8, dialogue: "People rarely remember every word — they remember how you made them feel.", visual_prompt: "Candid street conversation in natural golden hour light", camera_movement: "pan_left", transition: "slide", color_preset: "natural_realism", crop_mode: "cover" },
      { scene_number: 3, duration_seconds: 8, dialogue: "Apply this in every story and watch your audience connect immediately.", visual_prompt: "Natural confident speaker gesturing warmly", camera_movement: "pan_right", transition: "fade", color_preset: "natural_realism", crop_mode: "cover" },
      { scene_number: 4, duration_seconds: 5, dialogue: "Follow for more practical storytelling breakdowns.", visual_prompt: "Clean minimal follow call to action", camera_movement: "zoom_out", transition: "fade", color_preset: "natural_realism", crop_mode: "cover" },
    ],
  },
  {
    id: "instagram_reels_lifestyle",
    name: "Instagram Reels Lifestyle & Travel",
    category: "Social Media",
    description: "Soft warm aesthetic perfect for travel, cafes, and daily vlogs.",
    aspect_ratio: "9:16",
    resolution: "720x1280",
    duration: 20,
    style: "Cinematic",
    default_style: "Cinematic",
    speech_rate: 0.95,
    subtitle_style: "classic_cinema",
    color_preset: "warm_vintage",
    bgm_track: "ambient_cinematic.wav",
    scene_count: 3,
    scenes: [
      { scene_number: 1, duration_seconds: 6, dialogue: "Waking up where mornings move a little slower.", visual_prompt: "Natural sunlight streaming through sheer white window curtains", camera_movement: "subtle_push", transition: "fade", color_preset: "warm_vintage", crop_mode: "cover" },
      { scene_number: 2, duration_seconds: 8, dialogue: "Quiet coffee, fresh air, and nowhere you have to rush to.", visual_prompt: "Artisanal coffee cup beside wooden table in soft morning light", camera_movement: "pan_left", transition: "dissolve", color_preset: "warm_vintage", crop_mode: "cover" },
      { scene_number: 3, duration_seconds: 6, dialogue: "Save this reel for your next weekend getaway.", visual_prompt: "Golden hour coastal walk with natural horizon", camera_movement: "zoom_out", transition: "fade", color_preset: "warm_vintage", crop_mode: "cover" },
    ],
  },
  {
    id: "talking_avatar_pitch",
    name: "AI Presenter Pitch & Announcement",
    category: "Avatar",
    description: "Structured presenter announcement with identity-lock framing.",
    aspect_ratio: "9:16",
    resolution: "720x1280",
    duration: 20,
    style: "Cinematic",
    default_style: "Cinematic",
    speech_rate: 1.0,
    subtitle_style: "boxed_minimal",
    color_preset: "natural_realism",
    bgm_track: "upbeat_corporate.wav",
    scene_count: 3,
    scenes: [
      { scene_number: 1, duration_seconds: 6, dialogue: "Hello and welcome! Here is a quick update you do not want to miss.", visual_prompt: "Presenter portrait framing, exact original face and body preserved", camera_movement: "static", transition: "fade", color_preset: "natural_realism", crop_mode: "cover" },
      { scene_number: 2, duration_seconds: 8, dialogue: "Our new workflow makes creating realistic short videos faster than ever.", visual_prompt: "Clean studio screen showcase with natural lighting", camera_movement: "static", transition: "fade", color_preset: "natural_realism", crop_mode: "cover" },
      { scene_number: 3, duration_seconds: 6, dialogue: "Try it today and share your first short with the world.", visual_prompt: "Warm presenter closing frame with subtle call to action", camera_movement: "static", transition: "fade", color_preset: "natural_realism", crop_mode: "cover" },
    ],
  },
];

export const BUILTIN_AUDIO_TRACKS: AudioTrackItem[] = [
  { id: "ambient_cinematic.wav", filename: "ambient_cinematic.wav", title: "Ambient Cinematic", name: "Ambient Cinematic", url: "" },
  { id: "upbeat_corporate.wav", filename: "upbeat_corporate.wav", title: "Upbeat Corporate", name: "Upbeat Corporate", url: "" },
];

export const REALISM_DIRECTIVES =
  "exact original subject preserved pixel-faithfully, identical face structure, identical facial features (eyes, eyebrows, nose, lips, jawline, skin tone, hairline), identical body proportions, posture, clothing, and background structure, natural photorealistic lighting, authentic skin texture with natural pores, subtle natural camera movement only, realistic real-camera footage look";

export const IDENTITY_NEGATIVE_PROMPT =
  "face morphing, identity change, different person, altered facial features, body distortion, changed body shape, stretched limbs, extra fingers, deformed hands, plastic skin, waxy AI face, airbrushed CGI look, overly stylized, cartoon, anime, 3d render, unnatural glow, neon oversaturation, uncanny valley, flickering, warping, age change, outfit change, hair change, background warping";

export function buildLocalIdentitySpec(params: {
  prompt: string;
  motion_strength?: "locked" | "subtle" | "gentle";
  has_reference_image?: boolean;
  camera_movement?: string;
}) {
  const motion = params.motion_strength || "subtle";
  const presets = {
    locked: { motion_bucket_id: 18, augmentation_level: 0.0, denoise_strength: 0.15, cfg: 1.8, desc: "minimal breathing and micro-motion only, camera nearly locked" },
    subtle: { motion_bucket_id: 35, augmentation_level: 0.0, denoise_strength: 0.25, cfg: 2.0, desc: "subtle natural movement, soft blink, gentle natural camera drift" },
    gentle: { motion_bucket_id: 52, augmentation_level: 0.01, denoise_strength: 0.32, cfg: 2.2, desc: "gentle realistic motion while keeping face and body proportions unchanged" },
  }[motion];

  const parts = [params.prompt?.trim(), presets.desc, params.has_reference_image !== false ? REALISM_DIRECTIVES : ""].filter(Boolean);
  return {
    identity_lock: true,
    local_cpu_guarantee: "100% Exact Pixel Preservation — When using uploaded photos/videos locally with FFmpeg, nobody's face, body, outfit, or background is ever regenerated or morphed.",
    positive_prompt: parts.join(", "),
    negative_prompt: IDENTITY_NEGATIVE_PROMPT,
    recommended_camera_movement: params.camera_movement || "subtle_push",
    recommended_color_preset: "natural_realism",
    recommended_subtitle_style: "boxed_minimal",
    i2v_parameters: {
      motion_bucket_id: presets.motion_bucket_id,
      augmentation_level: presets.augmentation_level,
      denoise_strength: presets.denoise_strength,
      cfg: presets.cfg,
      preserve_aspect_ratio: true,
      face_structure_lock: true,
      body_proportion_lock: true,
    },
  };
}

// --- Local Storage Projects & Scenes ---

export function localListProjects(): Project[] {
  const projects = readJson<Project[]>(PROJECTS_KEY, []);
  const allScenes = readJson<Record<string, Scene[]>>(SCENES_KEY, {});
  return projects
    .map((p) => ({ ...p, scene_count: (allScenes[p.id] || []).length }))
    .sort((a, b) => (b.updated_at || "").localeCompare(a.updated_at || ""));
}

export function localGetProject(id: string): Project | null {
  return localListProjects().find((p) => p.id === id) || null;
}

export function localCreateProject(data: Partial<Project>): Project {
  const projects = readJson<Project[]>(PROJECTS_KEY, []);
  const proj: Project = {
    id: uid("proj"),
    title: data.title || "Untitled Short",
    topic: data.topic || "",
    language: data.language || "en",
    duration: data.duration || 30,
    aspect_ratio: data.aspect_ratio || "9:16",
    resolution: data.resolution || (data.aspect_ratio === "16:9" ? "1280x720" : "720x1280"),
    style: data.style || "Cinematic",
    narrator_voice: data.narrator_voice || "default",
    voice_provider: data.voice_provider || "browser",
    speech_rate: data.speech_rate ?? 1.0,
    speech_pitch: data.speech_pitch ?? 1.0,
    subtitle_style: data.subtitle_style || "boxed_minimal",
    color_preset: data.color_preset || "natural_realism",
    bgm_track: data.bgm_track || "ambient_cinematic.wav",
    has_subtitles: data.has_subtitles ?? true,
    has_bgm: data.has_bgm ?? true,
    status: "draft",
    created_at: nowIso(),
    updated_at: nowIso(),
    scene_count: 0,
  };
  writeJson(PROJECTS_KEY, [proj, ...projects]);
  return proj;
}

export function localUpdateProject(id: string, data: Partial<Project>): Project {
  const projects = readJson<Project[]>(PROJECTS_KEY, []);
  const updated = projects.map((p) => (p.id === id ? { ...p, ...data, updated_at: nowIso() } : p));
  writeJson(PROJECTS_KEY, updated);
  return localGetProject(id) || ({ id, ...data } as Project);
}

export function localDeleteProject(id: string): void {
  const projects = readJson<Project[]>(PROJECTS_KEY, []);
  writeJson(PROJECTS_KEY, projects.filter((p) => p.id !== id));
  const allScenes = readJson<Record<string, Scene[]>>(SCENES_KEY, {});
  delete allScenes[id];
  writeJson(SCENES_KEY, allScenes);
}

export function localListScenes(projectId: string): Scene[] {
  const allScenes = readJson<Record<string, Scene[]>>(SCENES_KEY, {});
  return (allScenes[projectId] || []).sort((a, b) => a.scene_number - b.scene_number);
}

export function localCreateScene(projectId: string, data: Partial<Scene>): Scene {
  const allScenes = readJson<Record<string, Scene[]>>(SCENES_KEY, {});
  const list = allScenes[projectId] || [];
  const sc: Scene = {
    id: uid("scn"),
    project_id: projectId,
    scene_number: data.scene_number ?? list.length + 1,
    duration_seconds: data.duration_seconds ?? 5,
    dialogue: data.dialogue || "",
    visual_prompt: data.visual_prompt || "",
    camera_movement: data.camera_movement || "subtle_push",
    transition: data.transition || "fade",
    color_preset: data.color_preset || "natural_realism",
    crop_mode: data.crop_mode || "cover",
    subtitle: data.subtitle || data.dialogue || "",
    media_path: data.media_path || "",
    custom_audio_path: data.custom_audio_path || "",
    generated_audio_path: "",
    generated_video_path: "",
    created_at: nowIso(),
  };
  allScenes[projectId] = [...list, sc];
  writeJson(SCENES_KEY, allScenes);
  return sc;
}

export function localUpdateScene(sceneId: string, data: Partial<Scene>): Scene {
  const allScenes = readJson<Record<string, Scene[]>>(SCENES_KEY, {});
  let found: Scene | null = null;
  for (const pid of Object.keys(allScenes)) {
    allScenes[pid] = allScenes[pid].map((s) => {
      if (s.id === sceneId) {
        found = { ...s, ...data };
        return found;
      }
      return s;
    });
  }
  writeJson(SCENES_KEY, allScenes);
  return found || ({ id: sceneId, ...data } as Scene);
}

export function localDeleteScene(sceneId: string): void {
  const allScenes = readJson<Record<string, Scene[]>>(SCENES_KEY, {});
  for (const pid of Object.keys(allScenes)) {
    allScenes[pid] = allScenes[pid].filter((s) => s.id !== sceneId);
  }
  writeJson(SCENES_KEY, allScenes);
}

export function localReorderScenes(projectId: string, sceneIds: string[]): Scene[] {
  const allScenes = readJson<Record<string, Scene[]>>(SCENES_KEY, {});
  const list = allScenes[projectId] || [];
  const byId = new Map(list.map((s) => [s.id, s]));
  const reordered = sceneIds
    .map((id, idx) => {
      const s = byId.get(id);
      return s ? { ...s, scene_number: idx + 1 } : null;
    })
    .filter(Boolean) as Scene[];
  allScenes[projectId] = reordered;
  writeJson(SCENES_KEY, allScenes);
  return reordered;
}

// --- Smart Local Director (Extracts quoted dialogues & breaks any prompt into clean scenes!) ---

function splitPromptIntoScenes(prompt: string, duration: number, language: string, style: string) {
  const clean = prompt.trim();
  const quotedMatch = clean.match(/[""']([^""']{6,})[""']/);
  const quotedDialogue = quotedMatch ? quotedMatch[1].trim() : "";

  const rawSentences = clean
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 6);

  const count = Math.max(3, Math.min(4, duration <= 20 ? 3 : 4));
  const perDur = Math.max(2, Math.round((duration / count) * 10) / 10);

  if (quotedDialogue) {
    const visuals = rawSentences.length >= 2 ? rawSentences : [clean];
    const drafts = [
      {
        scene_number: 1,
        duration_seconds: perDur,
        dialogue: quotedDialogue,
        visual_prompt: `${visuals[0]} — ${REALISM_DIRECTIVES}`,
        camera_movement: "subtle_push",
        transition: "fade",
      },
      {
        scene_number: 2,
        duration_seconds: perDur,
        dialogue: language === "hi" ? "Shant, bhavya aur realistic drishya — asli face aur body structure bilkul unchanged." : "Natural close-up moment preserving exact facial expression and body posture.",
        visual_prompt: `${visuals[1] || visuals[0]} — subtle natural breathing, exact likeness preserved`,
        camera_movement: "slow_zoom",
        transition: "dissolve",
      },
      {
        scene_number: 3,
        duration_seconds: Math.max(2, Math.round((duration - perDur * 2) * 10) / 10),
        dialogue: language === "hi" ? "Kahani aage dekhne ke liye follow aur subscribe karein." : "Follow for the next chapter of this story.",
        visual_prompt: `Cinematic closing frame, warm volumetric lighting, natural realism — ${visuals[visuals.length - 1].slice(0, 140)}`,
        camera_movement: "zoom_out",
        transition: "fade",
      },
    ];
    return drafts;
  }

  const isHi = language === "hi";
  const topicShort = clean.slice(0, 80);
  const templates = isHi
    ? [
        `Kya aap jaante hain ${topicShort} ke peeche ki asli kahani?`,
        `Har chhoti detail aur real expression is pal ko khaas banati hai.`,
        `Yeh kahani yahin nahi rukti — iska sabse bada mod abhi baaki hai.`,
        `Aisi hi realistic shorts ke liye follow aur subscribe zaroor karein.`,
      ]
    : [
        `Here is the real story behind ${topicShort}.`,
        `Look closely at the natural details and authentic emotion in every frame.`,
        `Everything builds toward one unforgettable moment.`,
        `Follow for more realistic ${style.toLowerCase()} shorts every day.`,
      ];

  return Array.from({ length: count }, (_, idx) => ({
    scene_number: idx + 1,
    duration_seconds: idx === count - 1 ? Math.max(2, Math.round((duration - perDur * (count - 1)) * 10) / 10) : perDur,
    dialogue: templates[idx % templates.length],
    visual_prompt: `${rawSentences[idx] || clean.slice(0, 180)}`,
    camera_movement: idx === 0 ? "subtle_push" : idx === count - 1 ? "zoom_out" : idx % 2 === 1 ? "pan_left" : "pan_right",
    transition: "fade",
  }));
}

export function localRunDirector(
  prompt: string,
  duration = 30,
  language = "en",
  options?: { aspect_ratio?: string; style?: string; narrator_voice?: string }
): { project: Project; scenes: Scene[]; director_plan: any } {
  const aspect = options?.aspect_ratio || (prompt.toLowerCase().includes("16:9") ? "16:9" : "9:16");
  const style = options?.style || "Cinematic";
  const isHi = language === "hi" || /[\u0900-\u097F]/.test(prompt) || /\b(hindi|ayodhya|guruvar|sinhasan)\b/i.test(prompt);
  const finalLang = isHi ? "hi" : language;

  const vm = getVoiceModelById(options?.narrator_voice);
  const gm = vm ? getMatchedGraphicsForVoice(vm.id) : null;

  const project = localCreateProject({
    title: prompt.replace(/\s+/g, " ").trim().slice(0, 46) || "Directed Short",
    topic: prompt,
    duration,
    language: finalLang,
    aspect_ratio: aspect,
    style,
    narrator_voice: options?.narrator_voice || "default",
    speech_rate: vm?.rate ?? 1.0,
    speech_pitch: vm?.pitch ?? 1.0,
    color_preset: gm?.color_preset || "natural_realism",
    subtitle_style: gm?.subtitle_style || "boxed_minimal",
    bgm_track: "ambient_cinematic.wav",
    has_subtitles: true,
    has_bgm: true,
  });

  const drafts = splitPromptIntoScenes(prompt, duration, finalLang, style);
  const scenes = drafts.map((d) =>
    localCreateScene(project.id, {
      ...d,
      camera_movement: gm?.camera_movement || d.camera_movement,
      transition: gm?.transition || d.transition,
      color_preset: gm?.color_preset || "natural_realism",
      crop_mode: "cover",
      subtitle: d.dialogue,
    })
  );

  return {
    project: { ...project, scene_count: scenes.length },
    scenes,
    director_plan: {
      mode: "browser_cloud_studio",
      total_scenes: scenes.length,
      identity_lock: true,
      note: "Created in Browser Studio mode because no FFmpeg FastAPI backend is connected.",
    },
  };
}

export function localInstantiateTemplate(templateId: string, customTitle?: string) {
  const tpl = BUILTIN_TEMPLATES.find((t) => t.id === templateId) || BUILTIN_TEMPLATES[0];
  const project = localCreateProject({
    title: customTitle?.trim() || tpl.name,
    topic: tpl.description,
    duration: tpl.duration || 30,
    language: "en",
    aspect_ratio: tpl.aspect_ratio,
    resolution: tpl.resolution,
    style: tpl.style || tpl.default_style || "Cinematic",
    speech_rate: tpl.speech_rate || 1.0,
    subtitle_style: tpl.subtitle_style || "boxed_minimal",
    color_preset: tpl.color_preset,
    bgm_track: tpl.bgm_track,
    has_subtitles: true,
    has_bgm: true,
  });
  const scenes = (tpl.scenes || []).map((s) => localCreateScene(project.id, { ...s, subtitle: s.dialogue }));
  return { project: { ...project, scene_count: scenes.length }, scenes };
}

// --- Local Custom Voices ---

export function localListCustomVoices(): Voice[] {
  return readJson<Voice[]>(VOICES_KEY, []);
}

export function localCreateCustomVoice(data: Partial<Voice>): Voice {
  const list = localListCustomVoices();
  const id = uid("cv");
  const cv: Voice = {
    id: `custom:${id}`,
    raw_id: id,
    name: data.name || "Custom Voice",
    provider: data.provider || "preset",
    base_voice_id: data.base_voice_id || "browser_default",
    language: data.language || "en",
    culture: (data.language || "en").startsWith("hi") ? "hi-IN" : "en-US",
    gender: data.gender || "Custom",
    rate: data.rate ?? 1.0,
    pitch: data.pitch ?? 1.0,
    volume: data.volume ?? 100,
    supports_hindi: (data.language || "en").startsWith("hi"),
    engine: "Browser Custom Preset",
    is_custom: true,
    notes: data.notes || "",
  };
  writeJson(VOICES_KEY, [cv, ...list]);
  return cv;
}

export function localDeleteCustomVoice(voiceId: string): void {
  const rawId = voiceId.replace("custom:", "");
  writeJson(
    VOICES_KEY,
    localListCustomVoices().filter((v) => v.raw_id !== rawId && v.id !== voiceId)
  );
}

export function localGetBrowserVoices(): Voice[] {
  const custom = localListCustomVoices();
  const builtInModels: Voice[] = VOICE_MODELS.map((m) => ({
    id: m.id,
    name: m.name,
    culture: m.culture,
    gender: `${m.category_label}`,
    supports_hindi: m.supports_hindi,
    engine: m.engine,
    is_custom: false,
    rate: m.rate,
    pitch: m.pitch,
    volume: m.volume,
    language: m.language,
    notes: m.description,
  }));
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return [...custom, ...builtInModels];
  }
  const sys = window.speechSynthesis.getVoices().slice(0, 10).map((v) => ({
    id: v.name,
    name: v.name,
    culture: v.lang,
    gender: "System",
    supports_hindi: v.lang.toLowerCase().includes("hi"),
    engine: "Browser Speech",
    is_custom: false,
  }));
  return [...custom, ...builtInModels, ...sys];
}

// --- Local Bulk Batches ---

export function localCreateBulkBatch(payload: {
  prompts?: string[];
  items?: any[];
  duration?: number;
  aspect_ratio?: string;
  style?: string;
  language?: string;
  narrator_voice?: string;
}): BulkBatch {
  const prompts = payload.prompts || (payload.items || []).map((i) => i.prompt || i.topic || "").filter(Boolean);
  const batchId = uid("batch").slice(-8);
  const items = prompts.map((prompt, idx) => {
    const directed = localRunDirector(prompt, payload.duration || 30, payload.language || "en", {
      aspect_ratio: payload.aspect_ratio || "9:16",
      style: payload.style || "Cinematic",
      narrator_voice: payload.narrator_voice || "default",
    });
    return {
      id: `${batchId}_${idx + 1}`,
      item_id: `${batchId}_${idx + 1}`,
      item_index: idx,
      prompt,
      duration: payload.duration || 30,
      language: payload.language || "en",
      aspect_ratio: payload.aspect_ratio || "9:16",
      style: payload.style || "Cinematic",
      narrator_voice: payload.narrator_voice || "default",
      project_id: directed.project.id,
      job_id: null,
      status: "completed" as const,
      output_video_path: null,
      error: null,
    };
  });

  const batch: BulkBatch = {
    batch_id: batchId,
    status: "completed",
    duration: payload.duration || 30,
    aspect_ratio: payload.aspect_ratio || "9:16",
    style: payload.style || "Cinematic",
    language: payload.language || "en",
    narrator_voice: payload.narrator_voice || "default",
    use_ollama: false,
    total_items: items.length,
    completed_items: items.length,
    failed_items: 0,
    cancelled_items: 0,
    total_jobs: items.length,
    completed_jobs: items.length,
    failed_jobs: 0,
    created_at: nowIso(),
    items,
    jobs: items,
    message: `Created ${items.length} editable project(s) in Browser Studio mode.`,
  };

  const existing = readJson<BulkBatch[]>(BULK_KEY, []);
  writeJson(BULK_KEY, [batch, ...existing].slice(0, 20));
  return batch;
}

export function localListBulkBatches(): BulkBatch[] {
  return readJson<BulkBatch[]>(BULK_KEY, []);
}

export function localGetBulkBatch(batchId: string): BulkBatch | null {
  return localListBulkBatches().find((b) => b.batch_id === batchId) || null;
}

// --- Client-side SRT Export ---

export function buildSrtContent(scenes: Scene[]): string {
  const fmt = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.round((sec - Math.floor(sec)) * 1000);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
  };
  let t = 0;
  let idx = 1;
  const lines: string[] = [];
  for (const sc of scenes) {
    const txt = (sc.subtitle || sc.dialogue || "").trim();
    const dur = Number(sc.duration_seconds) || 5;
    if (txt) {
      lines.push(String(idx++), `${fmt(t)} --> ${fmt(t + dur)}`, txt, "");
    }
    t += dur;
  }
  return lines.join("\n");
}
