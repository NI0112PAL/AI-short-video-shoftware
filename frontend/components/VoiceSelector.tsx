"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Voice } from "@/lib/types";
import { fetchVoices, previewVoice } from "@/lib/api";
import { Mic, Play, AlertCircle, Plus, Loader2 } from "lucide-react";

interface VoiceSelectorProps {
  selectedVoice: string;
  onSelectVoice: (voiceId: string) => void;
  language?: string;
  speechRate?: number;
  speechPitch?: number;
}

export default function VoiceSelector({
  selectedVoice,
  onSelectVoice,
  language = "en",
  speechRate = 1.0,
  speechPitch = 1.0,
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
  const systemVoices = voices.filter((v) => !v.is_custom);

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
        // Browser speechSynthesis already played directly
        setTimeout(() => setIsPlayingPreview(false), 1800);
      }
    } catch (err) {
      alert("Voice preview error: " + err);
      setIsPlayingPreview(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-studio-300 flex items-center gap-1.5">
          <Mic className="w-3.5 h-3.5 text-accent-purple" />
          Narrator Voice Engine
        </label>
        <div className="flex items-center gap-2.5">
          <Link
            href="/voices"
            className="flex items-center gap-1 text-[11px] font-medium text-accent-cyan hover:underline"
          >
            <Plus className="w-3 h-3" />
            <span>Custom Voice</span>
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
        className="w-full bg-studio-950 border border-studio-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
      >
        {customVoices.length > 0 && (
          <optgroup label="Your Custom Voices">
            {customVoices.map((v) => (
              <option key={v.id} value={v.id}>
                ★ {v.name} ({v.engine} · {(v.rate ?? 1).toFixed(2)}x / {(v.pitch ?? 1).toFixed(2)}p)
              </option>
            ))}
          </optgroup>
        )}
        <optgroup label="System & Neural Voices">
          {systemVoices.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name} ({v.culture}) {v.supports_hindi ? "· [Hindi Ready]" : ""}
            </option>
          ))}
        </optgroup>
      </select>

      {isHindi && !hasHindiNative && (
        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <span>
            <strong>Hindi Voice Tip:</strong> Abhi koi native Devanagari Hindi TTS installed nahi hai. You can record/upload your own Hindi narration directly on each scene card, or create a custom voice in <Link href="/voices" className="underline text-amber-200">Voice Studio</Link>.
          </span>
        </div>
      )}
    </div>
  );
}
