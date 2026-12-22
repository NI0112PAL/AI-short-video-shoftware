"use client";

import { useState, useRef } from "react";
import { Scene } from "@/lib/types";
import { uploadMedia, uploadSceneAudio, deleteSceneAudio, getSceneAudioUrl, generateIdentityLockedPrompt, previewVoice } from "@/lib/api";
import { detectVoiceFromText } from "@/lib/voiceMatcher";
import {
  Camera,
  Layers,
  Sparkles,
  Upload,
  Trash2,
  Clock,
  MessageSquare,
  Check,
  ChevronUp,
  ChevronDown,
  Palette,
  Crop,
  Video,
  X,
  Film,
  Mic,
  Square,
  Volume2,
  ShieldCheck,
  Copy
} from "lucide-react";

interface SceneEditorProps {
  scene: Scene;
  isSelected: boolean;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onSelect: () => void;
  onUpdate: (data: Partial<Scene>) => void;
  onDelete: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onOpenMediaLibrary?: () => void;
}

export default function SceneEditor({
  scene,
  isSelected,
  canMoveUp = false,
  canMoveDown = false,
  onSelect,
  onUpdate,
  onDelete,
  onMoveUp,
  onMoveDown,
  onOpenMediaLibrary,
}: SceneEditorProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [identitySpec, setIdentitySpec] = useState<any | null>(null);
  const [loadingSpec, setLoadingSpec] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const handleOpenIdentitySpec = async () => {
    try {
      setLoadingSpec(true);
      const spec = await generateIdentityLockedPrompt({
        prompt: scene.visual_prompt || scene.dialogue,
        motion_strength: "subtle",
        has_reference_image: Boolean(scene.media_path),
        camera_movement: scene.camera_movement || "subtle_push",
      });
      setIdentitySpec(spec);
    } catch (err) {
      alert("Could not generate identity-lock prompt: " + err);
    } finally {
      setLoadingSpec(false);
    }
  };

  const handleCopyText = (text: string, field: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1500);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    try {
      setIsUploading(true);
      const res = await uploadMedia(file);
      onUpdate({ media_path: res.file_path });
    } catch (err) {
      alert("Upload failed: " + err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSceneAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploadingAudio(true);
      const res = await uploadSceneAudio(scene.id, file, file.name, true);
      onUpdate({
        custom_audio_path: res.scene.custom_audio_path,
        duration_seconds: res.scene.duration_seconds,
      });
    } catch (err) {
      alert("Audio upload failed: " + err);
    } finally {
      setIsUploadingAudio(false);
    }
  };

  const handleStartSceneRecord = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        try {
          setIsUploadingAudio(true);
          const res = await uploadSceneAudio(scene.id, blob, `scene_${scene.scene_number}.webm`, true);
          onUpdate({
            custom_audio_path: res.scene.custom_audio_path,
            duration_seconds: res.scene.duration_seconds,
          });
        } catch (err) {
          alert("Saving recorded narration failed: " + err);
        } finally {
          setIsUploadingAudio(false);
        }
      };
      recorderRef.current = rec;
      rec.start();
      setIsRecordingAudio(true);
    } catch (err) {
      alert("Mic access denied or unavailable: " + err);
    }
  };

  const handleStopSceneRecord = () => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setIsRecordingAudio(false);
  };

  const handleRemoveSceneAudio = async () => {
    try {
      await deleteSceneAudio(scene.id);
      onUpdate({ custom_audio_path: "" });
    } catch (err) {
      alert("Failed to remove custom audio: " + err);
    }
  };

  const isVideoMedia = scene.media_path?.toLowerCase().match(/\.(mp4|mov|webm|avi|mkv)$/);
  const detectedVoice = detectVoiceFromText(scene.dialogue || scene.subtitle || "");

  const handlePreviewDetectedVoice = async () => {
    try {
      const blob = await previewVoice({
        voice_id: detectedVoice.voice_id,
        text: detectedVoice.spoken_text || scene.dialogue,
        rate: 1.0,
        pitch: 1.0,
      });
      if (blob.size > 0) {
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.onended = () => URL.revokeObjectURL(url);
        await audio.play();
      }
    } catch (err) {
      console.error("Detected voice preview error:", err);
    }
  };

  return (
    <div
      onClick={onSelect}
      className={`rounded-2xl p-4 transition-all duration-150 cursor-pointer border ${
        isSelected
          ? "bg-studio-850/90 border-accent-purple/50 shadow-lg shadow-accent-purple/10 glow-purple"
          : "bg-studio-900/60 border-studio-700/60 hover:bg-studio-850/60 hover:border-studio-600"
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          {/* Reorder Buttons */}
          <div className="flex flex-col gap-0.5" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={onMoveUp}
              disabled={!canMoveUp}
              className={`p-0.5 rounded hover:bg-studio-700 transition-colors ${
                canMoveUp ? "text-studio-300 hover:text-white" : "text-studio-700 cursor-not-allowed"
              }`}
              title="Move Scene Up"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onMoveDown}
              disabled={!canMoveDown}
              className={`p-0.5 rounded hover:bg-studio-700 transition-colors ${
                canMoveDown ? "text-studio-300 hover:text-white" : "text-studio-700 cursor-not-allowed"
              }`}
              title="Move Scene Down"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>

          <span className="w-6 h-6 rounded-lg bg-accent-purple/20 text-accent-purple text-xs font-bold flex items-center justify-center border border-accent-purple/30">
            {scene.scene_number}
          </span>
          <span className="text-xs font-semibold text-white">
            Scene {scene.scene_number}
          </span>
        </div>

        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          {/* Duration setting */}
          <div className="flex items-center gap-1 bg-studio-950/80 px-2 py-1 rounded-lg border border-studio-700/60 text-xs">
            <Clock className="w-3 h-3 text-studio-400" />
            <input
              type="number"
              min={1}
              max={60}
              step={0.5}
              value={scene.duration_seconds}
              onChange={(e) => onUpdate({ duration_seconds: parseFloat(e.target.value) || 1 })}
              className="w-12 bg-transparent text-right text-white font-medium focus:outline-none"
            />
            <span className="text-[10px] text-studio-400">s</span>
          </div>

          <button
            onClick={onDelete}
            className="p-1.5 rounded-lg text-studio-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
            title="Delete Scene"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Narration Dialogue */}
      <div className="space-y-3" onClick={(e) => e.stopPropagation()}>
        <div>
          <label className="text-[11px] font-medium text-studio-400 flex items-center gap-1.5 mb-1">
            <MessageSquare className="w-3 h-3 text-accent-indigo" />
            Narration Speech & Subtitle
          </label>
          <textarea
            rows={2}
            value={scene.dialogue}
            onChange={(e) => onUpdate({ dialogue: e.target.value, subtitle: e.target.value })}
            placeholder="Tip: Use speaker tags like Boy:, Girl:, Dadaji:, Dadiji:, Raja:, Rani: — voice matches automatically!"
            className="w-full bg-studio-950/70 border border-studio-700/80 rounded-xl px-3 py-2 text-xs text-white placeholder-studio-500 focus:outline-none focus:border-accent-purple transition-all resize-none"
          />
          {scene.dialogue && (
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/[0.06] text-[10px]">
              <span className="flex items-center gap-1.5 text-studio-300 truncate">
                <Mic className="w-3 h-3 text-accent-purple shrink-0" />
                <span>
                  Text Voice: <strong className="text-white">{detectedVoice.category_label}</strong> ({detectedVoice.voice_name.split("—")[0].trim()})
                </span>
              </span>
              <button
                type="button"
                onClick={handlePreviewDetectedVoice}
                className="text-accent-cyan hover:underline font-medium shrink-0"
              >
                Hear Voice
              </button>
            </div>
          )}
        </div>

        {/* Visual Prompt */}
        <div>
          <label className="text-[11px] font-medium text-studio-400 flex items-center gap-1.5 mb-1">
            <Sparkles className="w-3 h-3 text-accent-purple" />
            Visual Concept / Shot Description
          </label>
          <input
            type="text"
            value={scene.visual_prompt}
            onChange={(e) => onUpdate({ visual_prompt: e.target.value })}
            placeholder="Visual shot details..."
            className="w-full bg-studio-950/70 border border-studio-700/80 rounded-xl px-3 py-2 text-xs text-white placeholder-studio-500 focus:outline-none focus:border-accent-purple transition-all"
          />
        </div>

        {/* Camera Motion & Transition Selectors */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <div>
            <label className="text-[10px] text-studio-400 flex items-center gap-1 mb-1">
              <Camera className="w-3 h-3 text-accent-cyan" />
              Camera Movement
            </label>
            <select
              value={scene.camera_movement}
              onChange={(e) => onUpdate({ camera_movement: e.target.value })}
              className="w-full bg-studio-950/70 border border-studio-700/80 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-accent-purple"
            >
              <option value="subtle_push">Subtle Realistic Push (Face-Safe)</option>
              <option value="slow_zoom">Slow Zoom In</option>
              <option value="zoom_out">Slow Zoom Out</option>
              <option value="pan_left">Pan Left</option>
              <option value="pan_right">Pan Right</option>
              <option value="static">Static (100% Locked)</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] text-studio-400 flex items-center gap-1 mb-1">
              <Layers className="w-3 h-3 text-accent-amber" />
              Transition
            </label>
            <select
              value={scene.transition}
              onChange={(e) => onUpdate({ transition: e.target.value })}
              className="w-full bg-studio-950/70 border border-studio-700/80 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-accent-purple"
            >
              <option value="fade">Cross Fade</option>
              <option value="dissolve">Dissolve</option>
              <option value="wipe">Wipe</option>
              <option value="slide">Slide</option>
              <option value="none">Cut (None)</option>
            </select>
          </div>
        </div>

        {/* Color Grading & Crop Mode */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <div>
            <label className="text-[10px] text-studio-400 flex items-center gap-1 mb-1">
              <Palette className="w-3 h-3 text-pink-400" />
              Color Grading
            </label>
            <select
              value={scene.color_preset || "none"}
              onChange={(e) => onUpdate({ color_preset: e.target.value })}
              className="w-full bg-studio-950/70 border border-studio-700/80 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-accent-purple"
            >
              <option value="none">Natural / Original (No Filter)</option>
              <option value="natural_realism">Natural Realism (Subtle Film Look)</option>
              <option value="soft_daylight">Soft Daylight (Authentic Skin Tone)</option>
              <option value="cinematic_teal_orange">Cinematic Teal & Orange</option>
              <option value="moody_monochrome">Moody Monochrome</option>
              <option value="warm_vintage">Warm Vintage Film</option>
              <option value="cyberpunk_neon">Cyberpunk Neon</option>
              <option value="dramatic_bleach">Dramatic Bleach Bypass</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] text-studio-400 flex items-center gap-1 mb-1">
              <Crop className="w-3 h-3 text-emerald-400" />
              Reposition / Crop
            </label>
            <select
              value={scene.crop_mode || "cover"}
              onChange={(e) => onUpdate({ crop_mode: e.target.value })}
              className="w-full bg-studio-950/70 border border-studio-700/80 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-accent-purple"
            >
              <option value="cover">Fill & Crop (Cover)</option>
              <option value="contain">Fit with Bars (Contain)</option>
              <option value="stretch">Stretch to Ratio</option>
            </select>
          </div>
        </div>

        {/* Custom Media Selection (Image or Video) */}
        <div className="pt-2 border-t border-studio-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 cursor-pointer text-studio-300 hover:text-white bg-studio-800/80 hover:bg-studio-750 px-2.5 py-1.5 rounded-lg border border-studio-700 transition-colors">
              <Upload className="w-3 h-3 text-accent-purple" />
              <span>{isUploading ? "Uploading..." : "Upload File"}</span>
              <input
                type="file"
                accept="image/*,video/*"
                className="hidden"
                disabled={isUploading}
                onChange={handleFileUpload}
              />
            </label>

            {onOpenMediaLibrary && (
              <button
                type="button"
                onClick={onOpenMediaLibrary}
                className="flex items-center gap-1.5 text-studio-300 hover:text-white bg-studio-800/80 hover:bg-studio-750 px-2.5 py-1.5 rounded-lg border border-studio-700 transition-colors"
              >
                <Film className="w-3 h-3 text-accent-cyan" />
                <span>Library</span>
              </button>
            )}
          </div>

          {scene.media_path ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <div
                className="flex items-center gap-1 bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 px-2 py-1 rounded-lg text-[10px] font-semibold"
                title="Local FFmpeg mode preserves 100% original pixels — face and body never morph or distort."
              >
                <ShieldCheck className="w-3 h-3" />
                <span>Face & Body Locked</span>
              </div>
              <div className="flex items-center gap-1.5 bg-studio-800 border border-studio-700 text-studio-200 px-2 py-1 rounded-lg text-[11px]">
                {isVideoMedia ? <Video className="w-3 h-3 text-accent-cyan" /> : <Check className="w-3 h-3 text-emerald-400" />}
                <span className="truncate max-w-[110px]" title={scene.media_path}>
                  {scene.media_path.split(/[/\\]/).pop()}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdate({ media_path: "" })}
                  className="hover:text-red-400 ml-1 p-0.5"
                  title="Remove Custom Media (use synthetic card)"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>
          ) : (
            <span className="text-[10px] text-studio-500 italic">Synthetic Graphic Card</span>
          )}
        </div>

        {/* Identity-Locked Realistic Prompt Helper */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={handleOpenIdentitySpec}
            disabled={loadingSpec}
            className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-300 hover:text-emerald-200 bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1 rounded-lg border border-emerald-500/25 transition-colors"
          >
            <ShieldCheck className="w-3 h-3" />
            <span>{loadingSpec ? "Building..." : "Realistic Face-Lock Prompt (I2V)"}</span>
          </button>
          <span className="text-[10px] text-studio-500">
            Zero morphing · Original structure
          </span>
        </div>

        {identitySpec && (
          <div className="p-3 rounded-xl bg-studio-950 border border-emerald-500/30 space-y-2 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-300 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Identity-Lock Realistic Spec
              </span>
              <button
                type="button"
                onClick={() => setIdentitySpec(null)}
                className="text-studio-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[10px] text-emerald-200/80">{identitySpec.local_cpu_guarantee}</p>
            <div>
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-[10px] font-semibold text-studio-300">Locked Positive Prompt</span>
                <button
                  type="button"
                  onClick={() => handleCopyText(identitySpec.positive_prompt, "pos")}
                  className="text-[10px] text-accent-cyan flex items-center gap-0.5 hover:underline"
                >
                  <Copy className="w-2.5 h-2.5" />
                  {copiedField === "pos" ? "Copied!" : "Copy"}
                </button>
              </div>
              <p className="text-[10px] text-studio-400 bg-studio-900 p-2 rounded border border-studio-800 leading-relaxed">
                {identitySpec.positive_prompt}
              </p>
            </div>
            <div>
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-[10px] font-semibold text-studio-300">Negative Prompt (Blocks Morphing)</span>
                <button
                  type="button"
                  onClick={() => handleCopyText(identitySpec.negative_prompt, "neg")}
                  className="text-[10px] text-accent-cyan flex items-center gap-0.5 hover:underline"
                >
                  <Copy className="w-2.5 h-2.5" />
                  {copiedField === "neg" ? "Copied!" : "Copy"}
                </button>
              </div>
              <p className="text-[10px] text-studio-400 bg-studio-900 p-2 rounded border border-studio-800 leading-relaxed">
                {identitySpec.negative_prompt}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[10px] text-studio-300 pt-0.5 font-mono">
              <span className="bg-studio-900 px-2 py-0.5 rounded border border-studio-800">
                motion: {identitySpec.i2v_parameters.motion_bucket_id}
              </span>
              <span className="bg-studio-900 px-2 py-0.5 rounded border border-studio-800">
                denoise: {identitySpec.i2v_parameters.denoise_strength}
              </span>
              <span className="bg-studio-900 px-2 py-0.5 rounded border border-studio-800">
                cfg: {identitySpec.i2v_parameters.cfg}
              </span>
              <span className="bg-studio-900 px-2 py-0.5 rounded border border-studio-800">
                aug: {identitySpec.i2v_parameters.augmentation_level}
              </span>
            </div>
          </div>
        )}

        {/* Custom Scene Voiceover Override (Upload or Mic Record) */}
        <div className="pt-2 border-t border-studio-800/80 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {!isRecordingAudio ? (
                <button
                  type="button"
                  onClick={handleStartSceneRecord}
                  disabled={isUploadingAudio}
                  className="flex items-center gap-1 text-red-300 hover:text-red-200 bg-red-500/10 hover:bg-red-500/20 px-2.5 py-1.5 rounded-lg border border-red-500/30 transition-colors"
                  title="Record your own voice narration for this scene"
                >
                  <Mic className="w-3 h-3" />
                  <span>Record Voice</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopSceneRecord}
                  className="flex items-center gap-1 text-white bg-red-500 px-2.5 py-1.5 rounded-lg animate-pulse"
                >
                  <Square className="w-3 h-3" />
                  <span>Stop & Save</span>
                </button>
              )}

              <label className="flex items-center gap-1 cursor-pointer text-studio-300 hover:text-white bg-studio-800/80 hover:bg-studio-750 px-2.5 py-1.5 rounded-lg border border-studio-700 transition-colors">
                <Volume2 className="w-3 h-3 text-accent-amber" />
                <span>{isUploadingAudio ? "Processing..." : "Custom Audio"}</span>
                <input
                  type="file"
                  accept="audio/*,.wav,.mp3,.m4a,.ogg,.webm"
                  className="hidden"
                  disabled={isUploadingAudio}
                  onChange={handleSceneAudioUpload}
                />
              </label>
            </div>

            {scene.custom_audio_path ? (
              <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-300 px-2 py-1 rounded-lg text-[10px]">
                <Check className="w-3 h-3" />
                <span>Custom Voice Active</span>
                <button
                  type="button"
                  onClick={handleRemoveSceneAudio}
                  className="hover:text-red-400 ml-1"
                  title="Remove custom audio and use TTS"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <span className="text-[10px] text-studio-500 italic">Uses Narrator TTS</span>
            )}
          </div>

          {scene.custom_audio_path && (
            <audio
              controls
              src={`${getSceneAudioUrl(scene.id)}?v=${encodeURIComponent(scene.custom_audio_path)}`}
              className="w-full h-8"
            />
          )}
        </div>
      </div>
    </div>
  );
}
