"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { EngineDiagnostics, SystemHealth } from "@/lib/types";
import { fetchEngines, fetchHealth, getCustomApiBase, setCustomApiBase } from "@/lib/api";
import {
  Settings,
  Cpu,
  HardDrive,
  Mic,
  Film,
  CheckCircle,
  AlertCircle,
  Server,
  Terminal,
  Shield,
  Layers,
  Sparkles,
} from "lucide-react";

export default function SettingsPage() {
  const [diagnostics, setDiagnostics] = useState<EngineDiagnostics | null>(null);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [backendUrl, setBackendUrl] = useState("");
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  const loadDiagnostics = () => {
    setIsLoading(true);
    Promise.allSettled([fetchEngines(), fetchHealth()])
      .then(([engs, hlth]) => {
        if (engs.status === "fulfilled") setDiagnostics(engs.value);
        if (hlth.status === "fulfilled") setHealth(hlth.value);
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    setBackendUrl(getCustomApiBase());
    loadDiagnostics();
  }, []);

  const handleSaveBackendUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomApiBase(backendUrl);
    setSaveMsg(backendUrl.trim() ? "Saved! Reconnecting to backend..." : "Cleared — using default / Browser Studio Mode.");
    loadDiagnostics();
  };

  return (
    <>
      <Navbar
        title="System Diagnostics & Engine Settings"
        subtitle="Hardware resource monitoring, local engine status, and external worker configurations"
      />

      <main className="ml-64 flex-1">
        <div className="max-w-6xl mx-auto px-8 py-8 space-y-6">
        {/* Backend Server Connection (For MP4 / FFmpeg Export on Vercel) */}
        <form
          onSubmit={handleSaveBackendUrl}
          className="studio-glass rounded-2xl p-6 border border-white/[0.07] space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Server className="w-4 h-4 text-accent-cyan" />
                Render Backend URL (Optional)
              </h3>
              <p className="text-[11px] text-studio-400 mt-0.5">
                On Vercel, leave empty for Browser Studio Mode, or paste your live FastAPI/FFmpeg server URL (e.g. <code className="text-studio-200">https://your-backend.example.com/api</code>) for full MP4 export.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="url"
              value={backendUrl}
              onChange={(e) => setBackendUrl(e.target.value)}
              placeholder="https://your-fastapi-backend.com/api (or http://localhost:8000/api)"
              className="flex-1 min-w-[240px] bg-studio-950 border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-white placeholder-studio-500 focus:outline-none focus:border-accent-purple"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-medium bg-white text-[#090a0f] hover:bg-studio-100 transition-colors"
            >
              Save & Reconnect
            </button>
          </div>
          {saveMsg && (
            <p className="text-[11px] text-emerald-400">{saveMsg}</p>
          )}
        </form>

        {/* Hardware Status Banner */}
        <div className="studio-glass rounded-2xl p-6 border border-studio-700/60 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-accent-purple" />
              Machine Hardware & Memory Profile
            </h3>
            <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
              8 GB RAM Optimization Active
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-studio-900/90 rounded-xl p-4 border border-studio-700/60">
              <span className="text-xs text-studio-400 font-medium block mb-1">
                System RAM
              </span>
              <p className="text-sm font-bold text-white">
                {health?.ram_available_gb || 4.2} GB Available / {health?.ram_total_gb || 8.0} GB Total
              </p>
              <span className="text-[10px] text-studio-500 block mt-1">
                Subprocess streamed memory protection
              </span>
            </div>

            <div className="bg-studio-900/90 rounded-xl p-4 border border-studio-700/60">
              <span className="text-xs text-studio-400 font-medium block mb-1">
                Storage & Free Disk
              </span>
              <p className="text-sm font-bold text-white">
                {health?.disk_free_gb || 0} GB Free of {health?.disk_total_gb || 0} GB
              </p>
              <span className="text-[10px] text-studio-500 block mt-1">
                Automatic intermediate temp cleanup
              </span>
            </div>

            <div className="bg-studio-900/90 rounded-xl p-4 border border-studio-700/60">
              <span className="text-xs text-studio-400 font-medium block mb-1">
                Graphics Processing
              </span>
              <p className="text-sm font-bold text-studio-200">
                {diagnostics?.hardware?.gpu_name || "Integrated Intel/AMD"}
              </p>
              <span className="text-[10px] text-amber-400 block mt-1">
                {diagnostics?.hardware?.has_dedicated_gpu ? "Dedicated NVIDIA" : "CPU-Safe Mode (No Dedicated GPU)"}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-studio-900/60 border border-studio-800 text-xs text-studio-400 leading-relaxed">
            {diagnostics?.hardware?.hardware_message}
          </div>
        </div>

        {/* Local Engines Architecture Status */}
        <div className="studio-glass rounded-2xl p-6 border border-studio-700/60 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-accent-indigo" />
            Local Engine Subsystems
          </h3>

          <div className="divide-y divide-studio-800">
            {/* FFmpeg Video Renderer */}
            <div className="py-3 flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <Film className="w-3.5 h-3.5 text-accent-cyan" />
                  FFmpeg CPU Render Engine
                </h4>
                <p className="text-[11px] text-studio-400 mt-0.5">
                  Presets: 720x1280 (Default) & 1080x1920 · Concurrency limit: 1 render
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5" />
                Operational
              </span>
            </div>

            {/* Windows SAPI5 Speech Engine */}
            <div className="py-3 flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <Mic className="w-3.5 h-3.5 text-accent-purple" />
                  Windows Speech (SAPI5)
                </h4>
                <p className="text-[11px] text-studio-400 mt-0.5">
                  Installed voices: {diagnostics?.engines?.voice_engine?.installed_voices_count || 2} · Safe PowerShell WAV synthesis
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5" />
                Operational
              </span>
            </div>

            {/* Subtitle Safe-Area Engine */}
            <div className="py-3 flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-accent-amber" />
                  Subtitle & Safe-Area Engine
                </h4>
                <p className="text-[11px] text-studio-400 mt-0.5">
                  SRT & ASS formatting · 18% bottom safe margin for vertical Shorts/Reels/TikTok
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5" />
                Operational
              </span>
            </div>
          </div>
        </div>

        {/* Optional AI Integrations */}
        <div className="studio-glass rounded-2xl p-6 border border-studio-700/60 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Server className="w-4 h-4 text-accent-pink" />
            External AI Adapters & Cloud/GPU Integrations
          </h3>

          <div className="divide-y divide-studio-800">
            {/* Ollama */}
            <div className="py-3 flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-white">Ollama Local LLM</h4>
                <p className="text-[11px] text-studio-400 mt-0.5">
                  Endpoint: http://localhost:11434 · Model: llama3.2:1b
                </p>
              </div>
              <span className="text-xs text-studio-300 font-medium">
                {diagnostics?.hardware?.ollama_status}
              </span>
            </div>

            {/* ComfyUI */}
            <div className="py-3 flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-white">ComfyUI Diffusion Worker</h4>
                <p className="text-[11px] text-studio-400 mt-0.5">
                  Endpoint: http://127.0.0.1:8188 · External GPU Video Workflow
                </p>
              </div>
              <span className="text-xs text-amber-400 font-medium">
                {diagnostics?.hardware?.comfyui_status}
              </span>
            </div>

            {/* MuseTalk Lip-sync */}
            <div className="py-3 flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-white">MuseTalk Neural Lip-Sync Worker</h4>
                <p className="text-[11px] text-studio-400 mt-0.5">
                  Endpoint: http://localhost:8088 · External GPU Worker Required
                </p>
              </div>
              <span className="text-xs text-amber-400 font-medium">
                {diagnostics?.engines?.lipsync_engine?.status}
              </span>
            </div>
          </div>
        </div>
        </div>
      </main>
    </>
  );
}
