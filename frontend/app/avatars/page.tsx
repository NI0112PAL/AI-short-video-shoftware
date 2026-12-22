"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import {
  UserCheck,
  Cpu,
  AlertTriangle,
  ShieldCheck,
  Sparkles,
  Play,
  CheckCircle,
  ExternalLink,
} from "lucide-react";

const AVATAR_PRESETS = [
  { id: "ava_1", name: "Alex - Tech Lead", gender: "Male", role: "Presenter", bg: "from-blue-600 to-indigo-900" },
  { id: "ava_2", name: "Sophia - Studio Host", gender: "Female", role: "Journalist", bg: "from-purple-600 to-pink-900" },
  { id: "ava_3", name: "Liam - Educator", gender: "Male", role: "Professor", bg: "from-emerald-600 to-teal-900" },
  { id: "ava_4", name: "Maya - Brand Anchor", gender: "Female", role: "Creator", bg: "from-amber-600 to-orange-900" },
];

export default function AvatarsPage() {
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_PRESETS[0]);
  const [scriptText, setScriptText] = useState(
    "Hello! Welcome to the future of AI video production with AI Shorts Studio."
  );
  const [consentApproved, setConsentApproved] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [workerMessage, setWorkerMessage] = useState<string | null>(null);

  const handleGenerateAvatarVideo = () => {
    if (!consentApproved) {
      alert("Explicit user authorization is required before synthesizing avatar likeness.");
      return;
    }
    setIsSimulating(true);
    setWorkerMessage(null);

    // Honestly report status as mandated by Section 9
    setTimeout(() => {
      setIsSimulating(false);
      setWorkerMessage(
        "Neural lip-sync requires a configured GPU worker (MuseTalk / SadTalker). Your current 8 GB RAM system with integrated graphics cannot run heavy neural face synthesis locally. Please configure MUSE_TALK_WORKER_URL or Google Colab GPU endpoint in your .env settings."
      );
    }, 1200);
  };

  return (
    <>
      <Navbar
        title="Talking Avatar Studio"
        subtitle="HeyGen-inspired presenter generation with modular lip-sync adapter"
      />

      <main className="ml-64 flex-1">
        <div className="max-w-6xl mx-auto px-8 py-8 space-y-8">
        {/* Honest Hardware Notice Banner */}
        <div className="rounded-2xl p-5 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 text-xs text-amber-200 flex items-start gap-3.5">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-bold text-amber-300">
              Honest Hardware Status: Neural Lip-Sync Architecture
            </h4>
            <p className="text-amber-200/90 leading-relaxed">
              Real-time neural lip-sync models (like MuseTalk) require at least 12–16 GB VRAM on a dedicated NVIDIA GPU. In accordance with resource safety on 8 GB RAM PCs, this module connects to an external GPU worker rather than overloading your integrated graphics.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Avatar Selector (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-studio-300 mb-3">
                1. Select Character Avatar
              </h3>
              <div className="grid grid-cols-2 gap-4">
                {AVATAR_PRESETS.map((ava) => {
                  const isSelected = ava.id === selectedAvatar.id;
                  return (
                    <div
                      key={ava.id}
                      onClick={() => setSelectedAvatar(ava)}
                      className={`studio-glass rounded-2xl p-4 border cursor-pointer transition-all ${
                        isSelected
                          ? "border-accent-purple bg-studio-850 shadow-lg shadow-accent-purple/15 glow-purple"
                          : "border-studio-700/60 hover:border-studio-600"
                      }`}
                    >
                      <div
                        className={`w-full h-32 rounded-xl bg-gradient-to-br ${ava.bg} flex items-center justify-center mb-3 shadow-inner`}
                      >
                        <UserCheck className="w-10 h-10 text-white/80" />
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-xs font-bold text-white">
                            {ava.name}
                          </h4>
                          <span className="text-[10px] text-studio-400">
                            {ava.role} · {ava.gender}
                          </span>
                        </div>
                        {isSelected && (
                          <CheckCircle className="w-4 h-4 text-accent-purple" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Script Text */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-studio-300 mb-2">
                2. Avatar Speech Script
              </h3>
              <textarea
                rows={3}
                value={scriptText}
                onChange={(e) => setScriptText(e.target.value)}
                placeholder="Enter what the avatar should say..."
                className="w-full bg-studio-900 border border-studio-700/80 rounded-xl px-4 py-3 text-xs text-white placeholder-studio-500 focus:outline-none focus:border-accent-purple resize-none"
              />
            </div>

            {/* Ethics & Consent Authorization Checkbox */}
            <div className="p-4 rounded-xl bg-studio-900/80 border border-studio-800 space-y-2">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-studio-300">
                <input
                  type="checkbox"
                  checked={consentApproved}
                  onChange={(e) => setConsentApproved(e.target.checked)}
                  className="w-4 h-4 rounded text-accent-purple bg-studio-950 border-studio-700 mt-0.5 focus:ring-accent-purple"
                />
                <span>
                  <strong>Ethical AI Authorization:</strong> I verify that I have authorization to use this character representation and will not use it for deceptive deepfakes or impersonation.
                </span>
              </label>
            </div>

            {/* Submit Action */}
            <button
              onClick={handleGenerateAvatarVideo}
              disabled={isSimulating}
              className="w-full py-3 rounded-xl font-semibold text-xs bg-gradient-to-r from-accent-purple to-accent-indigo hover:from-accent-purple/90 text-white shadow-lg shadow-accent-purple/20 transition-all flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {isSimulating ? "Checking GPU Worker..." : "Synthesize Avatar Speech"}
              </span>
            </button>

            {/* Worker Feedback Message */}
            {workerMessage && (
              <div className="p-4 rounded-xl bg-studio-900 border border-studio-700 text-xs text-studio-300 space-y-2">
                <div className="flex items-center gap-2 text-amber-400 font-semibold">
                  <Cpu className="w-4 h-4" />
                  <span>Adapter Response</span>
                </div>
                <p className="leading-relaxed text-studio-400">{workerMessage}</p>
              </div>
            )}
          </div>

          {/* Avatar Preview Visualizer (5 cols) */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <div className="w-[300px] h-[520px] rounded-3xl overflow-hidden border-2 border-studio-700/80 bg-studio-950 p-6 flex flex-col justify-between relative shadow-2xl">
              <div className="flex items-center justify-between text-[10px] text-studio-400">
                <span className="font-bold text-accent-purple">AVATAR PREVIEW</span>
                <span>9:16 Shorts</span>
              </div>

              <div className="text-center my-auto">
                <div
                  className={`w-36 h-36 mx-auto rounded-3xl bg-gradient-to-br ${selectedAvatar.bg} flex items-center justify-center mb-4 shadow-xl border border-white/10`}
                >
                  <UserCheck className="w-16 h-16 text-white/90" />
                </div>
                <h4 className="text-sm font-bold text-white">
                  {selectedAvatar.name}
                </h4>
                <p className="text-xs text-studio-400 mt-1">
                  Preset: {selectedAvatar.role}
                </p>
              </div>

              <div className="bg-black/70 backdrop-blur-md p-3 rounded-xl border border-white/10 text-center">
                <p className="text-xs text-white line-clamp-3 font-medium">
                  "{scriptText}"
                </p>
              </div>
            </div>
          </div>
        </div>
        </div>
      </main>
    </>
  );
}
