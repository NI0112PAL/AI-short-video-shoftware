"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import {
  getSavedLipSyncWorkerUrl,
  setSavedLipSyncWorkerUrl,
  checkLipSyncWorkerStatus,
  generateLipSyncVideo,
} from "@/lib/api";
import {
  UserCheck,
  Cpu,
  AlertTriangle,
  Sparkles,
  CheckCircle,
  Upload,
  Download,
  Loader2,
  RefreshCw,
  ShieldCheck,
  FileAudio,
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
  const [workerUrl, setWorkerUrl] = useState("");
  const [workerStatus, setWorkerStatus] = useState<{
    available: boolean;
    status: string;
    engine?: string;
    message?: string;
  } | null>(null);
  const [checkingWorker, setCheckingWorker] = useState(false);

  const [faceFile, setFaceFile] = useState<File | null>(null);
  const [facePreviewUrl, setFacePreviewUrl] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [consentApproved, setConsentApproved] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [resultVideoUrl, setResultVideoUrl] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const refreshWorker = async (urlOverride?: string) => {
    setCheckingWorker(true);
    try {
      const target = urlOverride !== undefined ? urlOverride : workerUrl;
      const st = await checkLipSyncWorkerStatus(target);
      setWorkerStatus(st);
    } finally {
      setCheckingWorker(false);
    }
  };

  useEffect(() => {
    const saved = getSavedLipSyncWorkerUrl();
    setWorkerUrl(saved);
    refreshWorker(saved);
  }, []);

  const handleSaveWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedLipSyncWorkerUrl(workerUrl);
    setErrorMsg(null);
    setSuccessMsg(workerUrl.trim() ? "Worker URL saved! Checking connection..." : "Worker URL cleared.");
    await refreshWorker(workerUrl);
  };

  const handleFaceSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFaceFile(f);
    if (facePreviewUrl) URL.revokeObjectURL(facePreviewUrl);
    setFacePreviewUrl(URL.createObjectURL(f));
    setResultVideoUrl("");
  };

  const handleAudioSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setAudioFile(f);
  };

  const handleGenerateLipSync = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!consentApproved) {
      setErrorMsg("Please check the Ethical AI Authorization box before generating lip-sync.");
      return;
    }
    if (!faceFile) {
      setErrorMsg("Please upload a face photo or video clip first.");
      return;
    }
    if (!audioFile) {
      setErrorMsg("Please upload a speech audio file (.wav, .mp3, .m4a).");
      return;
    }
    try {
      setIsGenerating(true);
      const mp4Blob = await generateLipSyncVideo({
        faceFile,
        audioFile,
        consentGranted: true,
        workerUrl,
      });
      if (resultVideoUrl) URL.revokeObjectURL(resultVideoUrl);
      const url = URL.createObjectURL(mp4Blob);
      setResultVideoUrl(url);
      setSuccessMsg("Lip-synced MP4 generated with original face & body identity preserved!");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <>
      <Navbar
        title="Talking Avatar & GPU Lip-Sync Studio"
        subtitle="Connect a free Google Colab T4 GPU (16 GB VRAM) worker for real lip-sync on any PC"
      />

      <main className="ml-64 flex-1">
        <div className="max-w-6xl mx-auto px-8 py-8 space-y-6">
          {/* Free Colab T4 GPU Worker Connection Card */}
          <form
            onSubmit={handleSaveWorker}
            className="studio-glass rounded-2xl p-5 border border-white/[0.08] space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-accent-cyan" />
                <h3 className="text-sm font-semibold text-white">
                  GPU Lip-Sync Worker Connection (Free Colab T4)
                </h3>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                    workerStatus?.available
                      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                      : "bg-amber-500/10 text-amber-300 border-amber-500/25"
                  }`}
                >
                  {workerStatus?.available ? "Online · GPU Ready" : "Not Connected"}
                </span>
              </div>
              <a
                href="https://colab.research.google.com"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-accent-cyan hover:underline flex items-center gap-1"
              >
                <span>Open Google Colab</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <p className="text-[11px] text-studio-400 leading-relaxed">
              Your PC has <strong className="text-studio-200">5.85 GB usable RAM + AMD iGPU</strong> (no CUDA). Upload{" "}
              <code className="text-studio-200">workflows/AI_Shorts_Studio_Colab_LipSync.ipynb</code> to Google Colab (T4 GPU), run all cells, and paste the{" "}
              <code className="text-studio-200">https://xxxx.trycloudflare.com</code> URL below!
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="url"
                value={workerUrl}
                onChange={(e) => setWorkerUrl(e.target.value)}
                placeholder="https://xxxx.trycloudflare.com"
                className="flex-1 min-w-[240px] bg-studio-950 border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-white placeholder-studio-500 focus:outline-none focus:border-accent-purple"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-medium bg-white text-[#090a0f] hover:bg-studio-100 transition-colors"
              >
                Save & Connect
              </button>
              <button
                type="button"
                onClick={() => refreshWorker()}
                disabled={checkingWorker}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white/[0.05] hover:bg-white/[0.1] text-studio-200 border border-white/[0.08]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingWorker ? "animate-spin" : ""}`} />
                <span>Check</span>
              </button>
            </div>
            {workerStatus?.message && !workerStatus.available && (
              <p className="text-[11px] text-amber-300/90">{workerStatus.message}</p>
            )}
          </form>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Controls (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              {/* Upload Face + Audio */}
              <div className="studio-glass rounded-2xl p-5 border border-white/[0.07] space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-studio-300">
                    1. Upload Subject & Speech Audio
                  </h3>
                  <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/25">
                    <ShieldCheck className="w-3 h-3" />
                    Face & Body Preserved
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex flex-col items-center justify-center p-5 rounded-xl bg-studio-950 border border-dashed border-white/[0.14] hover:border-accent-purple cursor-pointer transition-colors text-center gap-2">
                    <Upload className="w-5 h-5 text-accent-purple" />
                    <span className="text-xs font-semibold text-white">
                      {faceFile ? faceFile.name : "Upload Face Photo / Video"}
                    </span>
                    <span className="text-[10px] text-studio-400">PNG, JPG, WEBP, MP4, MOV</span>
                    <input type="file" accept="image/*,video/*" className="hidden" onChange={handleFaceSelect} />
                  </label>

                  <label className="flex flex-col items-center justify-center p-5 rounded-xl bg-studio-950 border border-dashed border-white/[0.14] hover:border-accent-cyan cursor-pointer transition-colors text-center gap-2">
                    <FileAudio className="w-5 h-5 text-accent-cyan" />
                    <span className="text-xs font-semibold text-white">
                      {audioFile ? audioFile.name : "Upload Speech Audio"}
                    </span>
                    <span className="text-[10px] text-studio-400">WAV, MP3, M4A, OGG, WEBM</span>
                    <input type="file" accept="audio/*" className="hidden" onChange={handleAudioSelect} />
                  </label>
                </div>
              </div>

              {/* Preset Characters (Optional Reference) */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-studio-300 mb-3">
                  2. Presenter Reference Presets
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {AVATAR_PRESETS.map((ava) => {
                    const isSelected = ava.id === selectedAvatar.id;
                    return (
                      <div
                        key={ava.id}
                        onClick={() => setSelectedAvatar(ava)}
                        className={`studio-glass rounded-xl p-3.5 border cursor-pointer transition-all flex items-center gap-3 ${
                          isSelected
                            ? "border-accent-purple/70 bg-white/[0.06]"
                            : "border-white/[0.06] hover:border-white/[0.14]"
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${ava.bg} flex items-center justify-center shrink-0`}>
                          <UserCheck className="w-5 h-5 text-white/90" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-semibold text-white truncate">{ava.name}</h4>
                          <span className="text-[10px] text-studio-400">{ava.role} · {ava.gender}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Ethics & Consent Authorization Checkbox */}
              <div className="p-4 rounded-xl bg-white/[0.025] border border-white/[0.07]">
                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-studio-300">
                  <input
                    type="checkbox"
                    checked={consentApproved}
                    onChange={(e) => setConsentApproved(e.target.checked)}
                    className="w-4 h-4 rounded text-accent-purple bg-studio-950 border-studio-700 mt-0.5"
                  />
                  <span>
                    <strong>Ethical AI Authorization:</strong> I verify that I have permission to use this person&apos;s photo/video and voice, and will not use it for deceptive deepfakes or impersonation.
                  </span>
                </label>
              </div>

              {/* Submit Action */}
              <button
                onClick={handleGenerateLipSync}
                disabled={isGenerating}
                className="w-full py-3 rounded-xl font-semibold text-xs bg-gradient-to-r from-accent-purple to-accent-indigo hover:opacity-95 text-white shadow-lg shadow-accent-purple/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Running GPU Lip-Sync...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate Lip-Synced Video</span>
                  </>
                )}
              </button>
            </div>

            {/* Right Preview Visualizer (5 cols) */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="w-[300px] h-[520px] rounded-3xl overflow-hidden border border-white/[0.1] bg-studio-950 p-4 flex flex-col justify-between relative shadow-2xl">
                <div className="flex items-center justify-between text-[10px] text-studio-400 z-10">
                  <span className="font-semibold text-accent-purple uppercase tracking-wider">
                    {resultVideoUrl ? "LIP-SYNCED OUTPUT" : "SUBJECT PREVIEW"}
                  </span>
                  <span>9:16</span>
                </div>

                {resultVideoUrl ? (
                  <video
                    src={resultVideoUrl}
                    controls
                    autoPlay
                    loop
                    className="w-full flex-1 my-3 rounded-2xl object-contain bg-black"
                  />
                ) : facePreviewUrl ? (
                  faceFile?.type.startsWith("video/") ? (
                    <video
                      src={facePreviewUrl}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full flex-1 my-3 rounded-2xl object-contain bg-black"
                    />
                  ) : (
                    <img
                      src={facePreviewUrl}
                      alt="Uploaded subject"
                      className="w-full flex-1 my-3 rounded-2xl object-contain bg-black"
                    />
                  )
                ) : (
                  <div className="text-center my-auto px-4">
                    <div
                      className={`w-32 h-32 mx-auto rounded-3xl bg-gradient-to-br ${selectedAvatar.bg} flex items-center justify-center mb-4 shadow-xl border border-white/10`}
                    >
                      <UserCheck className="w-14 h-14 text-white/90" />
                    </div>
                    <h4 className="text-sm font-semibold text-white">Upload Face + Audio</h4>
                    <p className="text-[11px] text-studio-400 mt-1">
                      Connect your free Colab T4 URL above to generate real lip-synced MP4!
                    </p>
                  </div>
                )}

                {resultVideoUrl ? (
                  <a
                    href={resultVideoUrl}
                    download="lipsynced_short.mp4"
                    className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold hover:bg-emerald-500/30 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Lip-Synced MP4</span>
                  </a>
                ) : (
                  <div className="text-center text-[10px] text-studio-500">
                    Exact original face & body structure preserved
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
