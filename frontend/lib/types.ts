export interface Project {
  id: string;
  title: string;
  topic: string;
  language: string;
  duration: number;
  aspect_ratio: string;
  resolution: string;
  style: string;
  narrator_voice: string;
  voice_provider?: string;
  speech_rate?: number;
  speech_pitch?: number;
  subtitle_style?: string;
  color_preset?: string;
  bgm_track?: string;
  has_subtitles: boolean;
  has_bgm: boolean;
  status: string;
  created_at: string;
  updated_at: string;
  scene_count?: number;
}

export interface Scene {
  id: string;
  project_id: string;
  scene_number: number;
  duration_seconds: number;
  dialogue: string;
  visual_prompt: string;
  camera_movement: string;
  transition: string;
  color_preset?: string;
  crop_mode?: string;
  subtitle: string;
  media_path: string;
  custom_audio_path?: string;
  generated_audio_path: string;
  generated_video_path: string;
  created_at: string;
}

export interface Job {
  id: string;
  project_id?: string;
  job_type: string;
  status: "queued" | "running" | "completed" | "failed";
  progress: number;
  message: string;
  output_path?: string;
  error_details?: string;
  created_at: string;
  updated_at: string;
}

export interface Voice {
  id: string;
  raw_id?: string;
  name: string;
  culture: string;
  gender: string;
  supports_hindi: boolean;
  engine: string;
  is_custom?: boolean;
  provider?: string;
  base_voice_id?: string;
  language?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
  sample_audio_path?: string;
  sample_url?: string;
  model_path?: string;
  notes?: string;
}

export interface EngineDiagnostics {
  engines: {
    script_engine: {
      template_mode: string;
      ollama_ai_mode: string;
    };
    storyboard_engine: {
      status: string;
    };
    voice_engine: {
      status: string;
      installed_voices_count: number;
      hindi_native_support: boolean;
      providers?: Record<string, { name: string; available: boolean; voices_count: number }>;
    };
    video_engine: {
      cpu_ken_burns_slideshow: string;
      comfyui_worker: string;
    };
    subtitle_engine: {
      status: string;
    };
    render_engine: {
      status: string;
      default_preset: string;
      concurrency: string;
    };
    lipsync_engine: {
      available: boolean;
      worker_url?: string;
      status: string;
      message?: string;
    };
  };
  hardware: {
    has_dedicated_gpu: boolean;
    gpu_name: string;
    ollama_status: string;
    comfyui_status: string;
    hardware_message: string;
  };
}

export interface SystemHealth {
  status: string;
  app_name: string;
  version: string;
  disk_free_gb: number;
  disk_total_gb: number;
  ram_total_gb: number;
  ram_available_gb: number;
  ffmpeg_installed: boolean;
}

export interface TemplatePreset {
  id: string;
  name: string;
  category: string;
  description: string;
  aspect_ratio: string;
  resolution?: string;
  duration?: number;
  scene_count?: number;
  style?: string;
  default_style?: string;
  speech_rate?: number;
  subtitle_style?: string;
  color_preset: string;
  bgm_track: string;
  scenes?: Array<{
    scene_number: number;
    duration_seconds: number;
    dialogue: string;
    visual_prompt: string;
    camera_movement: string;
    transition: string;
    color_preset: string;
    crop_mode?: string;
  }>;
}

export interface MediaItem {
  id?: string;
  name: string;
  filename?: string;
  path: string;
  url: string;
  size_kb: number;
  is_video: boolean;
  is_audio?: boolean;
  media_type?: string;
}

export interface AudioTrackItem {
  id?: string;
  filename: string;
  title: string;
  name?: string;
  url: string;
  is_custom?: boolean;
}

export interface BulkBatchItem {
  id: string;
  item_id: string;
  item_index: number;
  prompt: string;
  duration: number;
  language: string;
  aspect_ratio: string;
  style: string;
  narrator_voice: string;
  project_id: string | null;
  job_id: string | null;
  status: "pending" | "generating" | "completed" | "failed" | "cancelled";
  output_video_path: string | null;
  error: string | null;
}

export interface BulkBatch {
  batch_id: string;
  status: string;
  duration: number;
  aspect_ratio: string;
  style: string;
  language: string;
  narrator_voice: string;
  use_ollama: boolean;
  total_items: number;
  completed_items: number;
  failed_items: number;
  cancelled_items: number;
  total_jobs: number;
  completed_jobs: number;
  failed_jobs: number;
  created_at: string;
  items: BulkBatchItem[];
  jobs: BulkBatchItem[];
  message?: string;
}
