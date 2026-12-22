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

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export async function fetchHealth(): Promise<SystemHealth> {
  const res = await fetch(`${API_BASE}/health`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch system health");
  return res.json();
}

export async function fetchEngines(): Promise<EngineDiagnostics> {
  const res = await fetch(`${API_BASE}/engines`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch engine diagnostics");
  return res.json();
}

export async function fetchProjects(): Promise<Project[]> {
  const res = await fetch(`${API_BASE}/projects`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch projects");
  return res.json();
}

export async function fetchProject(id: string): Promise<Project> {
  const res = await fetch(`${API_BASE}/projects/${id}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Project not found");
  return res.json();
}

export async function createProject(data: Partial<Project>): Promise<Project> {
  const res = await fetch(`${API_BASE}/projects`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create project");
  return res.json();
}

export async function updateProject(id: string, data: Partial<Project>): Promise<Project> {
  const res = await fetch(`${API_BASE}/projects/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update project");
  return res.json();
}

export async function deleteProject(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/projects/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete project");
}

export async function fetchScenes(projectId: string): Promise<Scene[]> {
  const res = await fetch(`${API_BASE}/projects/${projectId}/scenes`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch scenes");
  return res.json();
}

export async function createScene(projectId: string, data: Partial<Scene>): Promise<Scene> {
  const res = await fetch(`${API_BASE}/projects/${projectId}/scenes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create scene");
  return res.json();
}

export async function updateScene(sceneId: string, data: Partial<Scene>): Promise<Scene> {
  const res = await fetch(`${API_BASE}/scenes/${sceneId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update scene");
  return res.json();
}

export async function deleteScene(sceneId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/scenes/${sceneId}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete scene");
}

export async function reorderScenes(projectId: string, sceneIds: string[]): Promise<Scene[]> {
  const res = await fetch(`${API_BASE}/projects/${projectId}/scenes/reorder`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ scene_ids: sceneIds }),
  });
  if (!res.ok) throw new Error("Failed to reorder scenes");
  return res.json();
}

// --- Voices & Custom Voices ---

export async function fetchVoices(): Promise<{
  voices: Voice[];
  custom_voices?: Voice[];
  providers?: Record<string, { name: string; available: boolean; voices_count: number }>;
  has_hindi_native_support: boolean;
  note: string;
}> {
  const res = await fetch(`${API_BASE}/voices`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch voices");
  return res.json();
}

export async function previewVoice(params: {
  voice_id: string;
  text: string;
  rate?: number;
  pitch?: number;
  volume?: number;
}): Promise<Blob> {
  const res = await fetch(`${API_BASE}/voices/preview`, {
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
  if (!res.ok) throw new Error("Voice preview failed");
  return res.blob();
}

export async function fetchCustomVoices(): Promise<{ custom_voices: Voice[] }> {
  const res = await fetch(`${API_BASE}/voices/custom`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch custom voices");
  return res.json();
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
  const res = await fetch(`${API_BASE}/voices/custom`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create custom voice");
  return res.json();
}

export async function uploadCustomVoiceSample(formData: FormData): Promise<Voice> {
  const res = await fetch(`${API_BASE}/voices/custom/upload`, {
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
  const cleanId = voiceId.replace("custom:", "");
  const res = await fetch(`${API_BASE}/voices/custom/${cleanId}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete custom voice");
}

export function getCustomVoiceSampleUrl(voiceId: string): string {
  const cleanId = voiceId.replace("custom:", "");
  return `${API_BASE}/voices/custom/${cleanId}/sample`;
}

export async function uploadSceneAudio(
  sceneId: string,
  file: Blob | File,
  filename: string = "narration.webm",
  syncDuration: boolean = true
): Promise<{ scene: Scene; audio_duration: number; audio_url: string }> {
  const formData = new FormData();
  formData.append("file", file, filename);
  formData.append("sync_duration", String(syncDuration));
  const res = await fetch(`${API_BASE}/voices/scene-audio/${sceneId}`, {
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
  const res = await fetch(`${API_BASE}/voices/scene-audio/${sceneId}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete scene audio");
  return res.json();
}

export function getSceneAudioUrl(sceneId: string): string {
  return `${API_BASE}/voices/scene-audio/${sceneId}`;
}

// --- Media & Audio Library ---

export async function uploadMedia(file: File): Promise<{ id: string; filename: string; url: string; file_path: string }> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_BASE}/media/upload`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) throw new Error("Failed to upload media");
  return res.json();
}

export async function fetchMediaLibrary(): Promise<{ media: MediaItem[] }> {
  const res = await fetch(`${API_BASE}/media/library`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch media library");
  return res.json();
}

export async function deleteMediaItem(mediaId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/media/${mediaId}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete media item");
}

export async function fetchAudioTracks(): Promise<{ tracks: AudioTrackItem[] }> {
  const res = await fetch(`${API_BASE}/media/audio-tracks`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch audio tracks");
  return res.json();
}

export async function uploadAudioTrack(file: File): Promise<AudioTrackItem> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_BASE}/media/audio-tracks/upload`, {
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
  const filename = nameOrPath.split(/[/\\]/).pop() || "";
  return `${API_BASE}/media/files/${encodeURIComponent(filename)}`;
}

// --- Rendering & Jobs ---

export async function triggerRender(projectId: string): Promise<Job> {
  const res = await fetch(`${API_BASE}/projects/${projectId}/render`, { method: "POST" });
  if (!res.ok) throw new Error("Failed to trigger render");
  return res.json();
}

export async function fetchJob(jobId: string): Promise<Job> {
  const res = await fetch(`${API_BASE}/jobs/${jobId}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch job");
  return res.json();
}

export async function fetchRecentJobs(): Promise<Job[]> {
  const res = await fetch(`${API_BASE}/jobs`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch recent jobs");
  return res.json();
}

// --- Generation, Templates, Director & Bulk ---

export async function generateProjectWizard(data: any): Promise<{ project: Project; scenes: Scene[]; script_info: any }> {
  const res = await fetch(`${API_BASE}/generation/wizard`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to run generation wizard");
  return res.json();
}

export async function fetchTemplates(): Promise<{ templates: TemplatePreset[] }> {
  const res = await fetch(`${API_BASE}/generation/templates`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch templates");
  return res.json();
}

export async function instantiateTemplate(
  templateId: string,
  customTitle?: string
): Promise<{ project: Project; scenes: Scene[] }> {
  const res = await fetch(`${API_BASE}/generation/templates/${templateId}/instantiate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ custom_title: customTitle || "" }),
  });
  if (!res.ok) throw new Error("Failed to instantiate template");
  return res.json();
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
  const res = await fetch(`${API_BASE}/generation/director`, {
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
  });
  if (!res.ok) throw new Error("Failed to run AI Director");
  return res.json();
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
  const res = await fetch(`${API_BASE}/generation/bulk`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to submit bulk generation");
  return res.json();
}

export async function fetchBulkBatches(): Promise<{ batches: BulkBatch[] }> {
  const res = await fetch(`${API_BASE}/generation/bulk`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch bulk batches");
  return res.json();
}

export async function fetchBulkStatus(batchId: string): Promise<BulkBatch> {
  const res = await fetch(`${API_BASE}/generation/bulk/${batchId}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch bulk status");
  return res.json();
}

export async function cancelBulkBatch(batchId: string): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/generation/bulk/${batchId}/cancel`, { method: "POST" });
  if (!res.ok) throw new Error("Failed to cancel bulk batch");
  return res.json();
}

export async function retryBulkBatch(batchId: string): Promise<BulkBatch> {
  const res = await fetch(`${API_BASE}/generation/bulk/${batchId}/retry`, { method: "POST" });
  if (!res.ok) throw new Error("Failed to retry bulk batch");
  return res.json();
}

export function getProjectOutputUrl(projectId: string, download: boolean = false): string {
  return `${API_BASE}/projects/${projectId}/output${download ? "?download=true" : ""}`;
}

export function getProjectSubtitlesUrl(projectId: string): string {
  return `${API_BASE}/projects/${projectId}/subtitles`;
}

export async function generateIdentityLockedPrompt(params: {
  prompt: string;
  motion_strength?: "locked" | "subtle" | "gentle";
  has_reference_image?: boolean;
  camera_movement?: string;
}): Promise<{
  identity_lock: boolean;
  local_cpu_guarantee: string;
  positive_prompt: string;
  negative_prompt: string;
  recommended_camera_movement: string;
  recommended_color_preset: string;
  recommended_subtitle_style: string;
  i2v_parameters: {
    motion_bucket_id: number;
    augmentation_level: number;
    denoise_strength: number;
    cfg: number;
    preserve_aspect_ratio: boolean;
    face_structure_lock: boolean;
    body_proportion_lock: boolean;
  };
}> {
  const res = await fetch(`${API_BASE}/generation/identity-prompt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error("Failed to build identity-locked prompt");
  return res.json();
}
