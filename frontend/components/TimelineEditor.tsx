"use client";

import { Scene } from "@/lib/types";
import { Plus, Volume2, Film } from "lucide-react";

interface TimelineEditorProps {
  scenes: Scene[];
  selectedSceneIndex: number;
  onSelectScene: (index: number) => void;
  onAddScene: () => void;
}

export default function TimelineEditor({
  scenes,
  selectedSceneIndex,
  onSelectScene,
  onAddScene,
}: TimelineEditorProps) {
  const totalDuration = scenes.reduce((sum, s) => sum + (s.duration_seconds || 5), 0);

  return (
    <div className="bg-[#0a0b10]/95 backdrop-blur-xl border-t border-white/[0.06] px-6 py-4 select-none">
      {/* Timeline Controls Header */}
      <div className="flex items-center justify-between mb-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-white flex items-center gap-1.5">
            <Film className="w-4 h-4 text-accent-purple" />
            Timeline Multi-Track
          </span>
          <span className="text-studio-400">
            Total Duration: <strong className="text-studio-200">{totalDuration.toFixed(1)}s</strong>
          </span>
        </div>

        <button
          onClick={onAddScene}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-studio-800 hover:bg-studio-700 text-white font-medium text-xs transition-colors border border-studio-700/60"
        >
          <Plus className="w-3.5 h-3.5 text-accent-purple" />
          <span>Add Scene</span>
        </button>
      </div>

      {/* Visual Video Scene Track */}
      <div className="flex items-stretch gap-2 overflow-x-auto pb-2">
        {scenes.map((s, idx) => {
          const isSelected = idx === selectedSceneIndex;
          const flexGrow = Math.max(1, Math.round(s.duration_seconds || 5));

          return (
            <div
              key={s.id || idx}
              onClick={() => onSelectScene(idx)}
              style={{ flex: `${flexGrow} 0 auto`, minWidth: "120px" }}
              className={`h-16 rounded-xl p-2.5 flex flex-col justify-between cursor-pointer transition-all border ${
                isSelected
                  ? "bg-white/[0.08] border-accent-purple/70 shadow-sm"
                  : "bg-white/[0.025] border-white/[0.06] hover:bg-white/[0.05] hover:border-white/[0.12]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-white">
                  #{s.scene_number}
                </span>
                <span className="text-[10px] text-studio-400 font-medium">
                  {s.duration_seconds}s
                </span>
              </div>
              <p className="text-[10px] text-studio-300 truncate">
                {s.dialogue || s.visual_prompt || "Empty scene"}
              </p>
            </div>
          );
        })}
      </div>

      {/* Synchronized Narration Audio Track */}
      <div className="mt-2 pt-2 border-t border-studio-800/80 flex items-center gap-2 text-[10px] text-studio-400">
        <span className="flex items-center gap-1 min-w-[70px]">
          <Volume2 className="w-3 h-3 text-accent-indigo" />
          Audio Track
        </span>
        <div className="flex-1 flex gap-2">
          {scenes.map((s, idx) => {
            const flexGrow = Math.max(1, Math.round(s.duration_seconds || 5));
            return (
              <div
                key={`audio_${idx}`}
                style={{ flex: `${flexGrow} 0 auto`, minWidth: "120px" }}
                className="h-4 rounded bg-studio-800/80 border border-studio-700/50 flex items-center px-1 overflow-hidden"
              >
                <div className="w-full h-1 bg-accent-indigo/40 rounded-full" />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
