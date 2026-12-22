"use client";

import { useState } from "react";
import { Sparkles, Globe, Clock, Palette, Film, Cpu, Music, Subtitles } from "lucide-react";

interface PromptInputProps {
  onSubmit: (data: {
    topic: string;
    language: string;
    duration: number;
    aspect_ratio: string;
    resolution: string;
    style: string;
    scene_count: number;
    has_subtitles: boolean;
    has_bgm: boolean;
    use_ollama: boolean;
  }) => void;
  isLoading?: boolean;
}

const STYLES = ["Cinematic", "Educational", "Motivational", "Documentary", "Tech Story"];

export default function PromptInput({ onSubmit, isLoading }: PromptInputProps) {
  const [topic, setTopic] = useState("");
  const [language, setLanguage] = useState("en");
  const [duration, setDuration] = useState(30);
  const [aspectRatio, setAspectRatio] = useState("9:16");
  const [resolution, setResolution] = useState("720x1280");
  const [style, setStyle] = useState("Cinematic");
  const [sceneCount, setSceneCount] = useState(4);
  const [hasSubtitles, setHasSubtitles] = useState(true);
  const [hasBgm, setHasBgm] = useState(false);
  const [useOllama, setUseOllama] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    onSubmit({
      topic,
      language,
      duration,
      aspect_ratio: aspectRatio,
      resolution,
      style,
      scene_count: sceneCount,
      has_subtitles: hasSubtitles,
      has_bgm: hasBgm,
      use_ollama: useOllama,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="studio-glass rounded-2xl p-6 border border-studio-700/60 space-y-6">
      {/* Topic Prompt Textarea */}
      <div>
        <label className="block text-xs font-semibold text-studio-300 uppercase tracking-wider mb-2">
          Video Topic & Idea Prompt
        </label>
        <div className="relative">
          <textarea
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. 3 shocking scientific discoveries about deep space, or secrets of human memory..."
            rows={3}
            className="w-full bg-studio-900/90 border border-studio-700/80 rounded-xl px-4 py-3 text-sm text-white placeholder-studio-500 focus:outline-none focus:border-accent-purple focus:ring-1 focus:ring-accent-purple transition-all resize-none"
            required
          />
        </div>
      </div>

      {/* Style Chips */}
      <div>
        <label className="block text-xs font-semibold text-studio-400 mb-2">
          Visual Style
        </label>
        <div className="flex flex-wrap gap-2">
          {STYLES.map((st) => (
            <button
              type="button"
              key={st}
              onClick={() => setStyle(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                style === st
                  ? "bg-accent-purple text-white shadow-md shadow-accent-purple/30 border border-accent-purple"
                  : "bg-studio-800 text-studio-400 hover:text-white border border-studio-700/50"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Configuration Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-studio-700/40">
        {/* Language */}
        <div>
          <label className="text-xs text-studio-400 mb-1.5 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-accent-indigo" />
            Script Language
          </label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full bg-studio-900 border border-studio-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
          >
            <option value="en">English (US)</option>
            <option value="hi">हिंदी (Hindi Script / Narration)</option>
          </select>
        </div>

        {/* Duration */}
        <div>
          <label className="text-xs text-studio-400 mb-1.5 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-accent-purple" />
            Duration & Scenes
          </label>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-full bg-studio-900 border border-studio-700/80 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
            >
              <option value={15}>15s (Short)</option>
              <option value={30}>30s (Optimal)</option>
              <option value={60}>60s (Long)</option>
            </select>
            <select
              value={sceneCount}
              onChange={(e) => setSceneCount(Number(e.target.value))}
              className="w-full bg-studio-900 border border-studio-700/80 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
            >
              <option value={3}>3 Scenes</option>
              <option value={4}>4 Scenes</option>
              <option value={5}>5 Scenes</option>
            </select>
          </div>
        </div>

        {/* Aspect Ratio & Resolution */}
        <div>
          <label className="text-xs text-studio-400 mb-1.5 flex items-center gap-1.5">
            <Film className="w-3.5 h-3.5 text-accent-cyan" />
            Format Preset
          </label>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={aspectRatio}
              onChange={(e) => {
                setAspectRatio(e.target.value);
                setResolution(e.target.value === "9:16" ? "720x1280" : "1280x720");
              }}
              className="w-full bg-studio-900 border border-studio-700/80 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
            >
              <option value="9:16">9:16 (Shorts/Reels)</option>
              <option value="16:9">16:9 (Landscape)</option>
            </select>
            <select
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              className="w-full bg-studio-900 border border-studio-700/80 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
            >
              <option value={aspectRatio === "9:16" ? "720x1280" : "1280x720"}>
                720p (8GB Safe)
              </option>
              <option value={aspectRatio === "9:16" ? "1080x1920" : "1920x1080"}>
                1080p (Full HD)
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-studio-700/40 text-xs text-studio-300">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={hasSubtitles}
            onChange={(e) => setHasSubtitles(e.target.checked)}
            className="w-4 h-4 rounded text-accent-purple bg-studio-900 border-studio-700 focus:ring-accent-purple"
          />
          <Subtitles className="w-3.5 h-3.5 text-studio-400" />
          <span>Burn Safe-Area Subtitles</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={useOllama}
            onChange={(e) => setUseOllama(e.target.checked)}
            className="w-4 h-4 rounded text-accent-purple bg-studio-900 border-studio-700 focus:ring-accent-purple"
          />
          <Cpu className="w-3.5 h-3.5 text-accent-indigo" />
          <span>Use Local Ollama LLM (Fallback to Offline Template)</span>
        </label>

        <button
          type="submit"
          disabled={isLoading || !topic.trim()}
          className="ml-auto flex items-center gap-2 px-6 py-2.5 rounded-xl font-semibold text-sm bg-gradient-to-r from-accent-purple to-accent-indigo hover:from-accent-purple/90 hover:to-accent-indigo/90 text-white shadow-lg shadow-accent-purple/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-[0.98]"
        >
          <Sparkles className="w-4 h-4" />
          <span>{isLoading ? "Generating Storyboard..." : "Generate AI Short"}</span>
        </button>
      </div>
    </form>
  );
}
