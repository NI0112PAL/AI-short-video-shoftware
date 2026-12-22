"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Voice } from "@/lib/types";
import { fetchVoices, previewVoice } from "@/lib/api";
import { VOICE_MODELS, getMatchedGraphicsForVoice, getVoiceModelById } from "@/lib/modelsCatalog";
import { Mic, Play, AlertCircle, Plus, Loader2, Palette } from "lucide-react";

interface VoiceSelectorProps {
  selectedVoice: string;
  onSelectVoice: (voiceId: string) => void;
  language?: string;
  speechRate?: number;
  speechPitch?: number;
  onMatchGraphics?: (graphicsId: string) => void;
}

export default function VoiceSelector({
  selectedVoice,
  onSelectVoice,
  language = "en",
  speechRate = 1.0,
  speechPitch = 1.0,
  onMatchGraphics,
}: VoiceSelectorProps) {
  const [voices, setVoices] = useState<Voice[]>([]);
  const [hasHindiNative, setHasHindiNative] = useState(false);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);

  useEffect(() => {
    fetchVoices()
      .then((res) => {
        setVoices(res.voices || []);
        setHasHindiNative(res.has_hindi_native_support);
        if (!selectedVoice && res.voices && res.voices.length > 0) {
          onSelectVoice(res.voices[0].id);
        }
      })
      .catch((err) => console.error("Error loading voices:", err));
  }, []);

  const isHindi = language.toLowerCase().includes("hi");
  const customVoices = voices.filter((v) => v.is_custom);
  const systemVoices = voices.filter((v) => !v.is_custom && !v.id.startsWith("model:"));
  const activeModel = getVoiceModelById(selectedVoice);
  const matchedGraphics = getMatchedGraphicsForVoice(selectedVoice);

  const handlePreview = async () => {
    if (!selectedVoice) return;
    try {
      setIsPlayingPreview(true);
      const blob = await previewVoice({
        voice_id: selectedVoice,
        text: isHindi
          ? "Namaste! AI Shorts Studio mein aapka swagat hai."
          : "Welcome to AI Shorts Studio. This is your narration preview.",
        rate: speechRate,
        pitch: speechPitch,
      });
      if (blob.size > 0) {
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.onended = () => {
          setIsPlayingPreview(false);
          URL.revokeObjectURL(url);
        };
        audio.onerror = () => {
          setIsPlayingPreview(false);
          URL.revokeObjectURL(url);
        };
        await audio.play();
      } else {
        setTimeout(() => setIsPlayingPreview(false), 1800);
      }
    } catch (err) {
      console.error("Voice preview error:", err);
      setIsPlayingPreview(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-studio-300 flex items-center gap-1.5">
          <Mic className="w-3.5 h-3.5 text-accent-purple" />
          Narrator Voice Model
        </label>
        <div className="flex items-center gap-2.5">
          <Link
            href="/voices"
            className="flex items-center gap-1 text-[11px] font-medium text-accent-cyan hover:underline"
          >
            <Plus className="w-3 h-3" />
            <span>Models</span>
          </Link>
          <button
            type="button"
            onClick={handlePreview}
            disabled={isPlayingPreview || !selectedVoice}
            className="flex items-center gap-1 text-[11px] font-medium text-accent-purple hover:text-accent-purple/80 transition-colors disabled:opacity-50"
          >
            {isPlayingPreview ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Play className="w-3 h-3" />
            )}
            <span>{isPlayingPreview ? "Playing..." : "Test Voice"}</span>
          </button>
        </div>
      </div>

      <select
        value={selectedVoice}
        onChange={(e) => onSelectVoice(e.target.value)}
        className="w-full bg-studio-950 border border-white/[0.1] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
      >
        <option value="auto_text">
          ✨ Auto (Match Voice From Lyrics / Text)
        </option>
        {customVoices.length > 0 && (
          <optgroup label="Your Custom Voices">
            {customVoices.map((v) => (
              <option key={v.id} value={v.id}>
                ★ {v.name} ({v.engine} · {(v.rate ?? 1).toFixed(2)}x)
              </option>
            ))}
          </optgroup>
        )}
        <optgroup label="Adult Male Models">
          {VOICE_MODELS.filter((m) => m.category === "male").map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({m.culture})
            </option>
          ))}
        </optgroup>
        <optgroup label="Adult Female Models">
          {VOICE_MODELS.filter((m) => m.category === "female").map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({m.culture})
            </option>
          ))}
        </optgroup>
        <optgroup label="Child Models (Male & Female)">
          {VOICE_MODELS.filter((m) => m.age_group === "child").map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} · [{m.category_label}]
            </option>
          ))}
        </optgroup>
        <optgroup label="Senior Citizen Models (Male & Female)">
          {VOICE_MODELS.filter((m) => m.age_group === "senior").map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} · [{m.category_label}]
            </option>
          ))}
        </optgroup>
        {systemVoices.length > 0 && (
          <optgroup label="System Voices">
            {systemVoices.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.culture})
              </option>
            ))}
          </optgroup>
        )}
      </select>

      {/* Matched Graphics Indicator */}
      {activeModel && (
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.07] text-[10px]">
          <span className="flex items-center gap-1.5 text-studio-300 truncate">
            <Palette className="w-3 h-3 text-accent-purple shrink-0" />
            <span className="truncate">
              Matched: <strong className="text-white">{matchedGraphics.name}</strong>
            </span>
          </span>
          {onMatchGraphics && (
            <button
              type="button"
              onClick={() => onMatchGraphics(matchedGraphics.id)}
              className="text-accent-cyan hover:underline font-medium shrink-0"
            >
              Apply
            </button>
          )}
        </div>
      )}

      {isHindi && !hasHindiNative && (
        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <span>
            <strong>Hindi Voice Tip:</strong> Child/Adult models use tuned pitch & speed automatically. For authentic native Hindi speech, record/upload per scene or install <code className="bg-black/30 px-1 rounded">edge-tts</code> locally.
          </span>
        </div>
      )}
    </div>
  );
}
