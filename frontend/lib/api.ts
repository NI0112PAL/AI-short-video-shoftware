import {
  Project,
  Scene,
  Job,
  Voice,
  EngineDiagnostics,
  SystemHealth,
  TemplatePreset,
  MediaItem,
  AudioTrackItem,
  BulkBatch,
} from "./types";
import {
  BUILTIN_TEMPLATES,
  BUILTIN_AUDIO_TRACKS,
  buildLocalIdentitySpec,
  localListProjects,
  localGetProject,
  localCreateProject,
  localUpdateProject,
  localDeleteProject,
  localListScenes,
  localCreateScene,
  localUpdateScene,
  localDeleteScene,
  localReorderScenes,
  localRunDirector,
  localInstantiateTemplate,
  localListCustomVoices,
  localCreateCustomVoice,
  localDeleteCustomVoice,
  localGetBrowserVoices,
  localCreateBulkBatch,
  localListBulkBatches,
  localGetBulkBatch,
  buildSrtContent,
} from "./localStudio";
import { getVoiceModelById } from "./modelsCatalog";
import { detectVoiceFromText } from "./voiceMatcher";

const BACKEND_URL_STORAGE_KEY = "studio_api_url";

export function getApiBase(): string {
  if (typeof window !== "undefined") {
    const custom = window.localStorage.getItem(BACKEND_URL_STORAGE_KEY)?.trim();
    if (custom) {
      return custom.replace(/\/+$/, "");
    }
  }
  const envUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, "");
  }
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return "http://localhost:8000/api";
    }
    // On remote deployments (e.g. Vercel) without NEXT_PUBLIC_API_URL, do NOT fire failing localhost requests
    return "";
  }
  return "";
}

export function setCustomApiBase(url: string): void {
  if (typeof window === "undefined") return;
  const clean = url.trim().replace(/\/+$/, "");
  if (clean) {
    window.localStorage.setItem(BACKEND_URL_STORAGE_KEY, clean);
  } else {
    window.localStorage.removeItem(BACKEND_URL_STORAGE_KEY);
  }
  _backendOnlineCache = null;
}

export function getCustomApiBase(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(BACKEND_URL_STORAGE_KEY) || "";
}

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

let _backendOnlineCache: boolean | null = null;
let _lastCheckAt = 0;

export async function isBackendConnected(force = false): Promise<boolean> {
  const base = getApiBase();
  if (!base) {
    _backendOnlineCache = false;
    return false;
  }
  const now = Date.now();
  if (!force && _backendOnlineCache !== null && now - _lastCheckAt < 15000) {
    return _backendOnlineCache;
  }
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1800);
    const res = await fetch(`${base}/health`, { cache: "no-store", signal: ctrl.signal });
    clearTimeout(timer);
    _backendOnlineCache = res.ok;
  } catch {
    _backendOnlineCache = false;
  }
  _lastCheckAt = now;
  return _backendOnlineCache;
}

async function fetchJsonWithTimeout<T>(url: string, init?: RequestInit, timeoutMs = 4500): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(txt || `Request failed (${res.status})`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function isNetworkError(err: unknown): boolean {
  if (err instanceof TypeError) return true;
  const msg = String(err || "");
  return msg.includes("AbortError") || msg.includes("Failed to fetch") || msg.includes("NetworkError");
}

// --- System Health & Diagnostics ---

export async function fetchHealth(): Promise<SystemHealth> {
  const base = getApiBase();
  if (base) {
    try {
      const data = await fetchJsonWithTimeout<SystemHealth>(`${base}/health`, { cache: "no-store" }, 2500);
      _backendOnlineCache = true;
      return data;
    } catch {
      _backendOnlineCache = false;
    }
  }
  return {
    status: "cloud_preview",
    app_name: "AI Shorts Studio (Browser Studio Mode)",
    version: "2.0.0",
    disk_free_gb: 0,
    disk_total_gb: 0,
    ram_total_gb: 8.0,
    ram_available_gb: 4.0,
    ffmpeg_installed: false,
  };
}

export async function fetchEngines(): Promise<EngineDiagnostics> {
  const base = getApiBase();
  if (base) {
    try {
      const data = await fetchJsonWithTimeout<EngineDiagnostics>(`${base}/engines`, { cache: "no-store" }, 2500);
      _backendOnlineCache = true;
      return data;
    } catch {
      _backendOnlineCache = false;
    }
  }
  return {
    engines: {
      script_engine: {
        template_mode: "Active (Browser Studio Mode)",
        ollama_ai_mode: "Requires Local Backend",
      },
      storyboard_engine: { status: "Active (Browser Studio Mode)" },
      voice_engine: {
        status: "Browser Speech Preview Active",
        installed_voices_count: localGetBrowserVoices().length,
        hindi_native_support: false,
      },
      video_engine: {
        cpu_ken_burns_slideshow: "Connect Backend URL for FFmpeg MP4 Export",
        comfyui_worker: "External GPU Worker Required",
      },
      subtitle_engine: { status: "Active (Browser SRT Export)" },
      render_engine: {
        status: "Backend Not Connected",
        default_preset: "720x1280 (9:16 Shorts)",
        concurrency: "Run start_dev.ps1 locally or set Backend URL",
      },
      lipsync_engine: {
        available: false,
        status: "Requires External GPU Worker",
      },
    },
    hardware: {
      has_dedicated_gpu: false,
      gpu_name: "Browser Cloud Preview (No FFmpeg Server)",
      ollama_status: "Offline (Local backend required)",
      comfyui_status: "Requires External GPU Worker",
      hardware_message:
        "You are using the live Vercel Studio UI in Browser Mode. Projects, scripts, templates, identity-lock prompts, and SRT export work right here. Connect a running FastAPI/FFmpeg backend URL below (or run .\\scripts\\start_dev.ps1 locally) for MP4 video rendering.",
    },
  };
}

// --- Projects & Scenes ---

export async function fetchProjects(): Promise<Project[]> {
  const base = getApiBase();
  if (base) {
    try {
      return await fetchJsonWithTimeout<Project[]>(`${base}/projects`, { cache: "no-store" });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
      _backendOnlineCache = false;
    }
  }
  return localListProjects();
}

export async function fetchProject(id: string): Promise<Project> {
  const base = getApiBase();
  if (base && !id.startsWith("proj_")) {
    try {
      return await fetchJsonWithTimeout<Project>(`${base}/projects/${id}`, { cache: "no-store" });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  const local = localGetProject(id);
  if (!local) throw new Error("Project not found");
  return local;
}

export async function createProject(data: Partial<Project>): Promise<Project> {
  const base = getApiBase();
  if (base) {
    try {
      return await fetchJsonWithTimeout<Project>(`${base}/projects`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  return localCreateProject(data);
}

export async function updateProject(id: string, data: Partial<Project>): Promise<Project> {
  const base = getApiBase();
  if (base && !id.startsWith("proj_")) {
    try {
      return await fetchJsonWithTimeout<Project>(`${base}/projects/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  return localUpdateProject(id, data);
}

export async function deleteProject(id: string): Promise<void> {
  const base = getApiBase();
  if (base && !id.startsWith("proj_")) {
    try {
      await fetchJsonWithTimeout(`${base}/projects/${id}`, { method: "DELETE" });
      return;
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  localDeleteProject(id);
}

export async function fetchScenes(projectId: string): Promise<Scene[]> {
  const base = getApiBase();
  if (base && !projectId.startsWith("proj_")) {
    try {
      return await fetchJsonWithTimeout<Scene[]>(`${base}/projects/${projectId}/scenes`, { cache: "no-store" });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  return localListScenes(projectId);
}

export async function createScene(projectId: string, data: Partial<Scene>): Promise<Scene> {
  const base = getApiBase();
  if (base && !projectId.startsWith("proj_")) {
    try {
      return await fetchJsonWithTimeout<Scene>(`${base}/projects/${projectId}/scenes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  return localCreateScene(projectId, data);
}

export async function updateScene(sceneId: string, data: Partial<Scene>): Promise<Scene> {
  const base = getApiBase();
  if (base && !sceneId.startsWith("scn_")) {
    try {
      return await fetchJsonWithTimeout<Scene>(`${base}/scenes/${sceneId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  return localUpdateScene(sceneId, data);
}

export async function deleteScene(sceneId: string): Promise<void> {
  const base = getApiBase();
  if (base && !sceneId.startsWith("scn_")) {
    try {
      await fetchJsonWithTimeout(`${base}/scenes/${sceneId}`, { method: "DELETE" });
      return;
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  localDeleteScene(sceneId);
}

export async function reorderScenes(projectId: string, sceneIds: string[]): Promise<Scene[]> {
  const base = getApiBase();
  if (base && !projectId.startsWith("proj_")) {
    try {
      return await fetchJsonWithTimeout<Scene[]>(`${base}/projects/${projectId}/scenes/reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scene_ids: sceneIds }),
      });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  return localReorderScenes(projectId, sceneIds);
}

// --- Voices & Custom Voices ---

export async function fetchVoices(): Promise<{
  voices: Voice[];
  custom_voices?: Voice[];
  providers?: Record<string, { name: string; available: boolean; voices_count: number }>;
  has_hindi_native_support: boolean;
  note: string;
}> {
  const base = getApiBase();
  if (base) {
    try {
      return await fetchJsonWithTimeout(`${base}/voices`, { cache: "no-store" });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  const voices = localGetBrowserVoices();
  return {
    voices,
    custom_voices: localListCustomVoices(),
    providers: {
      browser_speech: {
        name: "Browser Speech Preview",
        available: typeof window !== "undefined" && "speechSynthesis" in window,
        voices_count: voices.filter((v) => !v.is_custom).length,
      },
      sapi5: { name: "Windows SAPI5 (Local Backend)", available: false, voices_count: 0 },
      piper: { name: "Piper ONNX (Local Backend)", available: false, voices_count: 0 },
    },
    has_hindi_native_support: voices.some((v) => v.supports_hindi),
    note: "Running in Browser Studio Mode. Save custom voice presets right here; connect local backend for WAV/MP4 rendering.",
  };
}

export async function previewVoice(params: {
  voice_id: string;
  text: string;
  rate?: number;
  pitch?: number;
  volume?: number;
}): Promise<Blob> {
  const base = getApiBase();
  if (base) {
    try {
      const res = await fetch(`${base}/voices/preview`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          voice_id: params.voice_id,
          text: params.text,
          rate: params.rate ?? 1.0,
          pitch: params.pitch ?? 1.0,
          volume: params.volume ?? 100,
        }),
      });
      if (res.ok) return await res.blob();
    } catch {
      // fall through to browser speechSynthesis
    }
  }

  // Smooth Browser Speech API fallback with Auto-Text + Voice Model pitch/rate/gender matching!
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    const autoMatch = params.voice_id === "auto_text" ? detectVoiceFromText(params.text) : null;
    const resolvedVoiceId = autoMatch ? autoMatch.voice_id : params.voice_id;
    const speakText = autoMatch ? (autoMatch.spoken_text || params.text) : (params.text || "AI Shorts Studio voice preview.");
    const vm = getVoiceModelById(resolvedVoiceId);
    const effectiveRate = vm ? vm.rate * (Math.abs((params.rate ?? 1) - 1) > 0.02 && !autoMatch ? params.rate! : 1) : (params.rate ?? 1.0);
    const effectivePitch = vm ? vm.pitch * (Math.abs((params.pitch ?? 1) - 1) > 0.02 && !autoMatch ? params.pitch! : 1) : (params.pitch ?? 1.0);
    const utter = new SpeechSynthesisUtterance(speakText);
    utter.rate = Math.max(0.5, Math.min(2.0, effectiveRate));
    utter.pitch = Math.max(0.4, Math.min(2.0, effectivePitch));
    utter.volume = Math.max(0, Math.min(1, (params.volume ?? 100) / 100));
    const sysVoices = window.speechSynthesis.getVoices();
    const match =
      sysVoices.find((v) => v.name === resolvedVoiceId) ||
      (vm?.gender === "Female"
        ? sysVoices.find((v) => /female|zira|aria|swara|heera|samantha|google/i.test(v.name))
        : sysVoices.find((v) => /male|david|mark|guy|madhur|ravi/i.test(v.name)));
    if (match) utter.voice = match;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
    return new Blob([], { type: "audio/wav" });
  }
  throw new Error("Voice preview requires a connected backend or browser speech support.");
}

export async function fetchCustomVoices(): Promise<{ custom_voices: Voice[] }> {
  const base = getApiBase();
  if (base) {
    try {
      return await fetchJsonWithTimeout(`${base}/voices/custom`, { cache: "no-store" });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  return { custom_voices: localListCustomVoices() };
}

export async function createCustomVoicePreset(data: {
  name: string;
  provider?: string;
  base_voice_id?: string;
  language?: string;
  gender?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
  model_path?: string;
  notes?: string;
}): Promise<Voice> {
  const base = getApiBase();
  if (base) {
    try {
      return await fetchJsonWithTimeout<Voice>(`${base}/voices/custom`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  return localCreateCustomVoice(data);
}

export async function uploadCustomVoiceSample(formData: FormData): Promise<Voice> {
  const base = getApiBase();
  if (!base) {
    throw new Error("Uploading audio voice samples requires a connected FastAPI/FFmpeg backend. Save a Tuned Preset in Browser Mode or run .\\scripts\\start_dev.ps1 locally.");
  }
  const res = await fetch(`${base}/voices/custom/upload`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Upload failed" }));
    throw new Error(err.detail || "Failed to upload custom voice sample");
  }
  return res.json();
}

export async function deleteCustomVoice(voiceId: string): Promise<void> {
  const base = getApiBase();
  const cleanId = voiceId.replace("custom:", "");
  if (base && !cleanId.startsWith("cv_")) {
    try {
      await fetchJsonWithTimeout(`${base}/voices/custom/${cleanId}`, { method: "DELETE" });
      return;
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  localDeleteCustomVoice(voiceId);
}

export function getCustomVoiceSampleUrl(voiceId: string): string {
  const cleanId = voiceId.replace("custom:", "");
  const base = getApiBase();
  return base ? `${base}/voices/custom/${cleanId}/sample` : "";
}

export async function uploadSceneAudio(
  sceneId: string,
  file: Blob | File,
  filename: string = "narration.webm",
  syncDuration: boolean = true
): Promise<{ scene: Scene; audio_duration: number; audio_url: string }> {
  const base = getApiBase();
  if (!base) {
    throw new Error("Per-scene audio upload requires a connected FastAPI/FFmpeg backend.");
  }
  const formData = new FormData();
  formData.append("file", file, filename);
  formData.append("sync_duration", String(syncDuration));
  const res = await fetch(`${base}/voices/scene-audio/${sceneId}`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Upload failed" }));
    throw new Error(err.detail || "Failed to upload scene narration");
  }
  return res.json();
}

export async function deleteSceneAudio(sceneId: string): Promise<{ success: boolean; scene: Scene }> {
  const base = getApiBase();
  if (!base) {
    return { success: true, scene: localUpdateScene(sceneId, { custom_audio_path: "" }) };
  }
  const res = await fetch(`${base}/voices/scene-audio/${sceneId}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete scene audio");
  return res.json();
}

export function getSceneAudioUrl(sceneId: string): string {
  const base = getApiBase();
  return base ? `${base}/voices/scene-audio/${sceneId}` : "";
}

// --- Media & Audio Library ---

export async function uploadMedia(file: File): Promise<{ id: string; filename: string; url: string; file_path: string }> {
  const base = getApiBase();
  if (base) {
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${base}/media/upload`, {
        method: "POST",
        body: formData,
      });
      if (res.ok) return await res.json();
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  // Browser-local preview fallback using Object URL (keeps face/body pixels 100% intact for live preview!)
  const objUrl = typeof window !== "undefined" ? URL.createObjectURL(file) : "";
  return {
    id: `local_${Date.now()}`,
    filename: file.name,
    url: objUrl,
    file_path: objUrl,
  };
}

export async function fetchMediaLibrary(): Promise<{ media: MediaItem[] }> {
  const base = getApiBase();
  if (base) {
    try {
      return await fetchJsonWithTimeout(`${base}/media/library`, { cache: "no-store" });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  return { media: [] };
}

export async function deleteMediaItem(mediaId: string): Promise<void> {
  const base = getApiBase();
  if (!base) return;
  await fetchJsonWithTimeout(`${base}/media/${mediaId}`, { method: "DELETE" });
}

export async function fetchAudioTracks(): Promise<{ tracks: AudioTrackItem[] }> {
  const base = getApiBase();
  if (base) {
    try {
      return await fetchJsonWithTimeout(`${base}/media/audio-tracks`, { cache: "no-store" });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  return { tracks: BUILTIN_AUDIO_TRACKS };
}

export async function uploadAudioTrack(file: File): Promise<AudioTrackItem> {
  const base = getApiBase();
  if (!base) {
    throw new Error("Uploading custom BGM tracks requires a connected FastAPI/FFmpeg backend.");
  }
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${base}/media/audio-tracks/upload`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "BGM upload failed" }));
    throw new Error(err.detail || "Failed to upload BGM track");
  }
  return res.json();
}

export function getMediaFileUrl(nameOrPath: string): string {
  if (!nameOrPath) return "";
  if (nameOrPath.startsWith("blob:") || nameOrPath.startsWith("data:") || nameOrPath.startsWith("http")) {
    return nameOrPath;
  }
  const base = getApiBase();
  if (!base) return "";
  const filename = nameOrPath.split(/[/\\]/).pop() || "";
  return `${base}/media/files/${encodeURIComponent(filename)}`;
}

// --- Rendering & Jobs ---

export async function triggerRender(projectId: string): Promise<Job> {
  const base = getApiBase();
  if (!base) {
    throw new Error(
      "MP4 video rendering needs the FastAPI/FFmpeg backend. Run .\\scripts\\start_dev.ps1 on your PC or set your Backend Server URL in Diagnostics (/settings). You can still edit scenes and export SRT subtitles right here!"
    );
  }
  try {
    return await fetchJsonWithTimeout<Job>(`${base}/projects/${projectId}/render`, { method: "POST" }, 10000);
  } catch (e) {
    if (isNetworkError(e)) {
      throw new Error(
        "Could not reach the FastAPI/FFmpeg backend server. Start it with .\\scripts\\start_dev.ps1 or configure Backend URL in Diagnostics (/settings)."
      );
    }
    throw e;
  }
}

export async function fetchJob(jobId: string): Promise<Job> {
  const base = getApiBase();
  if (!base) throw new Error("Backend not connected");
  return fetchJsonWithTimeout<Job>(`${base}/jobs/${jobId}`, { cache: "no-store" });
}

export async function fetchRecentJobs(): Promise<Job[]> {
  const base = getApiBase();
  if (!base) return [];
  try {
    return await fetchJsonWithTimeout<Job[]>(`${base}/jobs`, { cache: "no-store" });
  } catch {
    return [];
  }
}

// --- Generation, Templates, Director & Bulk ---

export async function generateProjectWizard(data: any): Promise<{ project: Project; scenes: Scene[]; script_info: any }> {
  const base = getApiBase();
  if (base) {
    try {
      return await fetchJsonWithTimeout(`${base}/generation/wizard`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }, 15000);
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  const res = localRunDirector(data.topic || "Untitled Short", data.duration || 30, data.language || "en", {
    aspect_ratio: data.aspect_ratio,
    style: data.style,
    narrator_voice: data.narrator_voice,
  });
  return { project: res.project, scenes: res.scenes, script_info: res.director_plan };
}

export async function fetchTemplates(): Promise<{ templates: TemplatePreset[] }> {
  const base = getApiBase();
  if (base) {
    try {
      return await fetchJsonWithTimeout(`${base}/generation/templates`, { cache: "no-store" });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  return { templates: BUILTIN_TEMPLATES };
}

export async function instantiateTemplate(
  templateId: string,
  customTitle?: string
): Promise<{ project: Project; scenes: Scene[] }> {
  const base = getApiBase();
  if (base) {
    try {
      return await fetchJsonWithTimeout(`${base}/generation/templates/${templateId}/instantiate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ custom_title: customTitle || "" }),
      });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  return localInstantiateTemplate(templateId, customTitle);
}

export async function runDirector(
  prompt: string,
  duration?: number,
  language?: string,
  options?: {
    aspect_ratio?: string;
    style?: string;
    narrator_voice?: string;
    use_ollama?: boolean;
  }
): Promise<{ project: Project; scenes: Scene[]; director_plan?: any }> {
  const base = getApiBase();
  if (base) {
    try {
      return await fetchJsonWithTimeout(`${base}/generation/director`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          duration: duration || 30,
          language: language || "en",
          aspect_ratio: options?.aspect_ratio,
          style: options?.style,
          narrator_voice: options?.narrator_voice,
          use_ollama: options?.use_ollama ?? false,
        }),
      }, 15000);
    } catch (e) {
      if (!isNetworkError(e)) throw e;
      _backendOnlineCache = false;
    }
  }
  return localRunDirector(prompt, duration || 30, language || "en", options);
}

export async function submitBulkGeneration(payload: {
  items?: any[];
  prompts?: string[];
  duration?: number;
  aspect_ratio?: string;
  style?: string;
  language?: string;
  narrator_voice?: string;
  use_ollama?: boolean;
}): Promise<BulkBatch> {
  const base = getApiBase();
  if (base) {
    try {
      return await fetchJsonWithTimeout<BulkBatch>(`${base}/generation/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }, 10000);
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  return localCreateBulkBatch(payload);
}

export async function fetchBulkBatches(): Promise<{ batches: BulkBatch[] }> {
  const base = getApiBase();
  if (base) {
    try {
      return await fetchJsonWithTimeout(`${base}/generation/bulk`, { cache: "no-store" });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  return { batches: localListBulkBatches() };
}

export async function fetchBulkStatus(batchId: string): Promise<BulkBatch> {
  const base = getApiBase();
  if (base) {
    try {
      return await fetchJsonWithTimeout<BulkBatch>(`${base}/generation/bulk/${batchId}`, { cache: "no-store" });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  const local = localGetBulkBatch(batchId);
  if (!local) throw new Error("Batch not found");
  return local;
}

export async function cancelBulkBatch(batchId: string): Promise<{ success: boolean }> {
  const base = getApiBase();
  if (base) {
    try {
      return await fetchJsonWithTimeout(`${base}/generation/bulk/${batchId}/cancel`, { method: "POST" });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  return { success: true };
}

export async function retryBulkBatch(batchId: string): Promise<BulkBatch> {
  const base = getApiBase();
  if (base) {
    try {
      return await fetchJsonWithTimeout<BulkBatch>(`${base}/generation/bulk/${batchId}/retry`, { method: "POST" });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  const local = localGetBulkBatch(batchId);
  if (!local) throw new Error("Batch not found");
  return local;
}

export function getProjectOutputUrl(projectId: string, download: boolean = false): string {
  const base = getApiBase();
  return base ? `${base}/projects/${projectId}/output${download ? "?download=true" : ""}` : "";
}

export function getProjectSubtitlesUrl(projectId: string): string {
  const base = getApiBase();
  return base ? `${base}/projects/${projectId}/subtitles` : "";
}

export function downloadClientSrt(title: string, scenes: Scene[]): void {
  if (typeof window === "undefined") return;
  const content = buildSrtContent(scenes);
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(title || "subtitles").replace(/[^a-zA-Z0-9_-]+/g, "_")}.srt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function generateIdentityLockedPrompt(params: {
  prompt: string;
  motion_strength?: "locked" | "subtle" | "gentle";
  has_reference_image?: boolean;
  camera_movement?: string;
}) {
  const base = getApiBase();
  if (base) {
    try {
      return await fetchJsonWithTimeout<ReturnType<typeof buildLocalIdentitySpec>>(`${base}/generation/identity-prompt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  return buildLocalIdentitySpec(params);
}

// --- Lip-Sync GPU Worker Connector (Colab T4 / MuseTalk / Wav2Lip) ---

const LIPSYNC_URL_KEY = "studio_lipsync_worker_url";

export function getSavedLipSyncWorkerUrl(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(LIPSYNC_URL_KEY) || "";
}

export function setSavedLipSyncWorkerUrl(url: string): void {
  if (typeof window === "undefined") return;
  const clean = url.trim().replace(/\/+$/, "");
  if (clean) window.localStorage.setItem(LIPSYNC_URL_KEY, clean);
  else window.localStorage.removeItem(LIPSYNC_URL_KEY);
}

export async function checkLipSyncWorkerStatus(workerUrl?: string): Promise<{
  available: boolean;
  worker_url?: string;
  status: string;
  engine?: string;
  message?: string;
}> {
  const cleanWorker = (workerUrl || getSavedLipSyncWorkerUrl()).trim().replace(/\/+$/, "");
  const base = getApiBase();
  if (base) {
    try {
      const q = cleanWorker ? `?worker_url=${encodeURIComponent(cleanWorker)}` : "";
      return await fetchJsonWithTimeout(`${base}/lipsync/status${q}`, { cache: "no-store" }, 4000);
    } catch {
      // fall through to direct worker check
    }
  }
  if (cleanWorker) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 3500);
      const r = await fetch(`${cleanWorker}/health`, { signal: ctrl.signal });
      clearTimeout(t);
      if (r.ok) {
        const d = await r.json().catch(() => ({}));
        return {
          available: true,
          worker_url: cleanWorker,
          status: "Online",
          engine: d.engine || "External GPU Lip-Sync Worker",
        };
      }
    } catch {
      // unreachable
    }
  }
  return {
    available: false,
    worker_url: cleanWorker,
    status: "Offline",
    message: "Paste your running Google Colab T4 Cloudflare Tunnel URL (https://xxxx.trycloudflare.com) to enable real GPU lip-sync.",
  };
}

export async function generateLipSyncVideo(params: {
  faceFile: File;
  audioFile: File;
  consentGranted: boolean;
  workerUrl?: string;
}): Promise<Blob> {
  if (!params.consentGranted) {
    throw new Error("Explicit ethical consent checkbox must be checked before generating lip-sync.");
  }
  const cleanWorker = (params.workerUrl || getSavedLipSyncWorkerUrl()).trim().replace(/\/+$/, "");
  const base = getApiBase();

  // Prefer backend proxy when connected
  if (base) {
    const fd = new FormData();
    fd.append("face", params.faceFile);
    fd.append("audio", params.audioFile);
    fd.append("consent_granted", "true");
    if (cleanWorker) fd.append("worker_url", cleanWorker);
    const res = await fetch(`${base}/lipsync/generate`, { method: "POST", body: fd });
    if (res.ok) return await res.blob();
    const err = await res.json().catch(() => ({ detail: "Lip-sync generation failed." }));
    throw new Error(err.detail || "Lip-sync generation failed.");
  }

  // Direct call to Colab Cloudflare Tunnel URL (CORS enabled on worker.py!)
  if (!cleanWorker) {
    throw new Error("No GPU Worker URL configured. Paste your Colab https://xxxx.trycloudflare.com URL first.");
  }
  const fd = new FormData();
  fd.append("face", params.faceFile);
  fd.append("audio", params.audioFile);
  const res = await fetch(`${cleanWorker}/generate`, { method: "POST", body: fd });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: `Worker error (${res.status})` }));
    throw new Error(err.detail || "GPU worker failed.");
  }
  return await res.blob();
}
