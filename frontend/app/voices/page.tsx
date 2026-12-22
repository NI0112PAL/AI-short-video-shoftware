"use client";

import { useState, useEffect, useRef } from "react";
import Navbar from "@/components/Navbar";
import { Voice } from "@/lib/types";
import {
  fetchVoices,
  createCustomVoicePreset,
  uploadCustomVoiceSample,
  deleteCustomVoice,
  previewVoice,
  getCustomVoiceSampleUrl,
} from "@/lib/api";
import { VOICE_MODELS, GRAPHICS_MODELS, getGraphicsModelById } from "@/lib/modelsCatalog";
import { detectVoiceFromText } from "@/lib/voiceMatcher";
import {
  Mic,
  Square,
  Upload,
  Play,
  Trash2,
  Plus,
  Sliders,
  Volume2,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  FileAudio,
  Palette,
} from "lucide-react";

export default function VoicesPage() {
  const [voices, setVoices] = useState<Voice[]>([]);
  const [customVoices, setCustomVoices] = useState<Voice[]>([]);
  const [providers, setProviders] = useState<Record<string, { name: string; available: boolean; voices_count: number }>>({});
  const [hasHindiNative, setHasHindiNative] = useState(false);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [modelFilter, setModelFilter] = useState<"all" | "male" | "female" | "male_child" | "female_child" | "senior_male" | "senior_female">("all");
  const [scriptSample, setScriptSample] = useState(
    "Dadaji: Beta, mehnat aur sacchai kabhi bekar nahi jaati.\nBoy: Ji Dadaji, main roz imaandari se kaam karunga!\nDadiji: Bhagwan tumhein hamesha khush aur safal rakhe.\nGirl: Chalo bhaiya, hum sab milkar seekhte hain!"
  );

  // Create form state
  const [mode, setMode] = useState<"preset" | "recording">("preset");
  const [name, setName] = useState("");
  const [baseVoiceId, setBaseVoiceId] = useState("");
  const [language, setLanguage] = useState("en");
  const [gender, setGender] = useState("Custom");
  const [rate, setRate] = useState(1.0);
  const [pitch, setPitch] = useState(1.0);
  const [volume, setVolume] = useState(100);
  const [notes, setNotes] = useState("");
  const [testText, setTestText] = useState("Welcome to AI Shorts Studio! This is my custom narrator voice.");
  const [saving, setSaving] = useState(false);

  // Recording / Upload sample state
  const [sampleFile, setSampleFile] = useState<File | Blob | null>(null);
  const [sampleFileName, setSampleFileName] = useState<string>("");
  const [samplePreviewUrl, setSamplePreviewUrl] = useState<string>("");
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const loadVoices = async () => {
    try {
      setLoading(true);
      const res = await fetchVoices();
      const all = res.voices || [];
      setVoices(all.filter((v) => !v.is_custom));
      setCustomVoices(res.custom_voices || all.filter((v) => v.is_custom));
      setProviders(res.providers || {});
      setHasHindiNative(res.has_hindi_native_support);
      if (!baseVoiceId) {
        const firstSys = all.find((v) => !v.is_custom);
        if (firstSys) setBaseVoiceId(firstSys.id);
      }
    } catch (err) {
      console.error("Failed to load voices:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVoices();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (samplePreviewUrl) URL.revokeObjectURL(samplePreviewUrl);
    };
  }, []);

  const handleStartRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setSampleFile(blob);
        setSampleFileName(`mic_voice_${Date.now()}.webm`);
        if (samplePreviewUrl) URL.revokeObjectURL(samplePreviewUrl);
        setSamplePreviewUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    } catch (err) {
      alert("Microphone access denied or unavailable: " + err);
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSampleFile(file);
    setSampleFileName(file.name);
    if (samplePreviewUrl) URL.revokeObjectURL(samplePreviewUrl);
    setSamplePreviewUrl(URL.createObjectURL(file));
  };

  const handlePreviewVoice = async (voiceId: string, customRate?: number, customPitch?: number, customVol?: number, customText?: string) => {
    try {
      setPlayingId(voiceId);
      const blob = await previewVoice({
        voice_id: voiceId,
        text: customText || testText || "Welcome to AI Shorts Studio.",
        rate: customRate ?? rate,
        pitch: customPitch ?? pitch,
        volume: customVol ?? volume,
      });
      if (blob.size > 0) {
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.onended = () => {
          setPlayingId(null);
          URL.revokeObjectURL(url);
        };
        audio.onerror = () => {
          setPlayingId(null);
          URL.revokeObjectURL(url);
        };
        await audio.play();
      } else {
        setTimeout(() => setPlayingId(null), 1800);
      }
    } catch (err) {
      alert("Preview failed: " + err);
      setPlayingId(null);
    }
  };

  const handleSaveCustomVoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      setSaving(true);
      setStatusMsg(null);
      if (mode === "recording") {
        if (!sampleFile) {
          alert("Please record your voice or upload an audio sample first.");
          setSaving(false);
          return;
        }
        const formData = new FormData();
        formData.append("file", sampleFile, sampleFileName || "voice_sample.webm");
        formData.append("name", name.trim());
        formData.append("language", language);
        formData.append("gender", gender);
        formData.append("base_voice_id", baseVoiceId);
        formData.append("rate", String(rate));
        formData.append("pitch", String(pitch));
        formData.append("volume", String(volume));
        formData.append("notes", notes);
        await uploadCustomVoiceSample(formData);
        setStatusMsg(`Custom voice "${name.trim()}" saved with audio sample!`);
      } else {
        await createCustomVoicePreset({
          name: name.trim(),
          provider: baseVoiceId.startsWith("edge:") ? "edge" : baseVoiceId.startsWith("piper:") ? "piper" : "preset",
          base_voice_id: baseVoiceId,
          language,
          gender,
          rate,
          pitch,
          volume,
          notes,
        });
        setStatusMsg(`Custom voice preset "${name.trim()}" saved!`);
      }

      setName("");
      setNotes("");
      setSampleFile(null);
      setSampleFileName("");
      if (samplePreviewUrl) {
        URL.revokeObjectURL(samplePreviewUrl);
        setSamplePreviewUrl("");
      }
      await loadVoices();
    } catch (err) {
      alert("Failed to save custom voice: " + err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (voice: Voice) => {
    if (!confirm(`Delete custom voice "${voice.name}"?`)) return;
    try {
      await deleteCustomVoice(voice.id);
      setStatusMsg(`Deleted "${voice.name}".`);
      await loadVoices();
    } catch (err) {
      alert("Failed to delete voice: " + err);
    }
  };

  return (
    <>
      <Navbar
        title="Custom Voice Studio"
        subtitle="Create tuned voice presets, record mic samples, and manage narrator voices for all projects"
      />

      <main className="ml-64 flex-1">
        <div className="max-w-6xl mx-auto px-8 py-8 space-y-6">
        {/* Honest Capability Banner */}
        <div className="rounded-2xl p-4 bg-gradient-to-r from-accent-purple/10 via-studio-900 to-studio-900 border border-accent-purple/25 text-xs text-studio-200 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1 leading-relaxed">
            <p>
              <strong>Real Custom Voice Support (100% CPU Safe):</strong> Aap apne tuned TTS presets (pitch + speed + volume) bana sakte hain, apna khud ka voice sample <strong>mic se record ya upload</strong> kar sakte hain, aur <strong>har scene ke liye alag custom narration audio</strong> Video Editor mein attach kar sakte hain.
            </p>
            <p className="text-studio-400">
              Honest note: Zero-shot AI voice cloning (kisi bhi naye text ko aapki exact voice mein bolna) ke liye dedicated NVIDIA GPU worker chahiye. Native offline Hindi ke liye Piper ONNX model <code className="text-studio-200">data/custom_voices/piper_models/</code> mein daal sakte hain ya optional <code className="text-studio-200">edge-tts</code> install kar sakte hain.
            </p>
          </div>
        </div>

        {/* Provider Status Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Object.entries(providers).map(([key, info]) => (
            <div
              key={key}
              className="studio-glass rounded-xl p-4 border border-studio-700/60 flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-bold text-white">{info.name}</p>
                <p className="text-[11px] text-studio-400 mt-0.5">
                  {info.available ? `${info.voices_count} voice(s) ready` : "Not installed / Optional"}
                </p>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  info.available
                    ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                    : "text-studio-400 bg-studio-850 border-studio-700"
                }`}
              >
                {info.available ? "Active" : "Optional"}
              </span>
            </div>
          ))}
        </div>

        {/* Built-in Studio Voice Models Gallery (Adult Male / Adult Female / Male Child / Female Child) */}
        <div className="studio-glass rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent-purple" />
                Studio Voice Models (11 Built-In)
              </h3>
              <p className="text-[11px] text-studio-400 mt-0.5">
                Indian Hindi & English — Adult Male, Adult Female, Male Child, Female Child, Baby Girl (Pari), Senior Male (Dadaji), aur Senior Female (Dadiji).
              </p>
            </div>
            <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.06] text-[11px]">
              {[
                { key: "all", label: "All (11)" },
                { key: "male", label: "Adult Male" },
                { key: "female", label: "Adult Female" },
                { key: "male_child", label: "Male Child" },
                { key: "female_child", label: "Female Child" },
                { key: "senior_male", label: "Senior Male" },
                { key: "senior_female", label: "Senior Female" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setModelFilter(tab.key as any)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                    modelFilter === tab.key
                      ? "bg-white text-[#090a0f]"
                      : "text-studio-400 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {VOICE_MODELS.filter((m) => modelFilter === "all" || m.category === modelFilter).map((m) => {
              const gm = getGraphicsModelById(m.matched_graphics_id);
              return (
                <div
                  key={m.id}
                  className="rounded-xl p-4 bg-white/[0.025] border border-white/[0.07] hover:border-white/[0.14] transition-all flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`text-[9px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full border ${
                          m.category === "male_child"
                            ? "bg-sky-500/15 text-sky-300 border-sky-500/30"
                            : m.category === "female_child"
                            ? "bg-pink-500/15 text-pink-300 border-pink-500/30"
                            : m.category === "senior_male"
                            ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                            : m.category === "senior_female"
                            ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                            : m.category === "female"
                            ? "bg-purple-500/15 text-purple-200 border-purple-500/30"
                            : "bg-indigo-500/15 text-indigo-200 border-indigo-500/30"
                        }`}
                      >
                        {m.category_label}
                      </span>
                      <button
                        type="button"
                        onClick={() => handlePreviewVoice(m.id, 1.0, 1.0, 100)}
                        disabled={playingId === m.id}
                        className="w-7 h-7 rounded-lg bg-white/[0.06] hover:bg-accent-purple text-white flex items-center justify-center transition-colors"
                        title={`Preview ${m.name}`}
                      >
                        {playingId === m.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <h4 className="text-xs font-semibold text-white leading-snug">{m.name}</h4>
                    <p className="text-[11px] text-studio-400 leading-relaxed mt-1">{m.description}</p>
                  </div>
                  <div className="space-y-1.5 pt-2 border-t border-white/[0.06] text-[10px]">
                    <div className="flex justify-between text-studio-400 tabular-nums">
                      <span>Pitch {m.pitch.toFixed(2)}x</span>
                      <span>Rate {m.rate.toFixed(2)}x</span>
                    </div>
                    {gm && (
                      <div className="flex items-center gap-1.5 text-studio-300 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/20"
                          style={{ background: gm.css_gradient }}
                        />
                        <span className="truncate">{gm.name}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Auto-Match Voice From Lyrics / Text Analyzer */}
        <div className="studio-glass rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Mic className="w-4 h-4 text-accent-purple" />
              Auto Voice From Lyrics / Script Text (Live Tester)
            </h3>
            <p className="text-[11px] text-studio-400 mt-0.5">
              Har line mein text ya speaker tag (`Boy:`, `Girl:`, `Dadaji:`, `Dadiji:`, `Raja:`, `Rani:`) likho — software automatically usi character ki voice aur matched graphics detect karke bolega!
            </p>
          </div>
          <textarea
            rows={4}
            value={scriptSample}
            onChange={(e) => setScriptSample(e.target.value)}
            className="w-full bg-studio-950 border border-white/[0.1] rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-accent-purple leading-relaxed"
          />
          <div className="space-y-2">
            {scriptSample
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean)
              .map((line, idx) => {
                const det = detectVoiceFromText(line);
                return (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white/[0.025] border border-white/[0.07] text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-studio-100 truncate">{det.spoken_text}</p>
                      <p className="text-[10px] text-studio-400 mt-0.5">
                        Detected: <strong className="text-white">{det.category_label}</strong> · {det.voice_name} · Matched: {det.matched_graphics_name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePreviewVoice(det.voice_id, 1.0, 1.0, 100, det.spoken_text)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-accent-purple text-white text-[11px] font-medium transition-colors shrink-0"
                    >
                      <Play className="w-3 h-3" />
                      <span>Play</span>
                    </button>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Built-in Graphics Models Gallery */}
        <div className="studio-glass rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Palette className="w-4 h-4 text-accent-cyan" />
              Matched Graphics Models (6 Visual Engines)
            </h3>
            <p className="text-[11px] text-studio-400 mt-0.5">
              Smooth visual presets jo automatically matching voice category, color grade, camera motion, aur subtitle style sync karte hain.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {GRAPHICS_MODELS.map((gm) => (
              <div
                key={gm.id}
                className="rounded-xl overflow-hidden bg-white/[0.025] border border-white/[0.07]"
              >
                <div
                  className="h-16 px-4 flex items-end pb-2.5"
                  style={{ background: gm.css_gradient }}
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-black/45 text-white border border-white/15">
                    {gm.category}
                  </span>
                </div>
                <div className="p-3.5 space-y-1.5">
                  <h4 className="text-xs font-semibold text-white">{gm.name}</h4>
                  <p className="text-[11px] text-studio-400 leading-relaxed">{gm.description}</p>
                  <div className="flex flex-wrap gap-1 pt-1 text-[9px] text-studio-300 font-mono">
                    <span className="bg-white/[0.04] px-1.5 py-0.5 rounded border border-white/[0.06]">
                      {gm.color_preset}
                    </span>
                    <span className="bg-white/[0.04] px-1.5 py-0.5 rounded border border-white/[0.06]">
                      {gm.camera_movement}
                    </span>
                    <span className="bg-white/[0.04] px-1.5 py-0.5 rounded border border-white/[0.06]">
                      {gm.subtitle_style}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {statusMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Create Custom Voice Form (6 cols) */}
          <form
            onSubmit={handleSaveCustomVoice}
            className="lg:col-span-6 studio-glass rounded-2xl p-6 border border-studio-700/60 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-accent-purple" />
                Create Custom Voice
              </h3>
              <div className="flex bg-studio-950 p-1 rounded-xl border border-studio-800 text-[11px]">
                <button
                  type="button"
                  onClick={() => setMode("preset")}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                    mode === "preset" ? "bg-accent-purple text-white" : "text-studio-400 hover:text-white"
                  }`}
                >
                  Tuned Preset
                </button>
                <button
                  type="button"
                  onClick={() => setMode("recording")}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                    mode === "recording" ? "bg-accent-purple text-white" : "text-studio-400 hover:text-white"
                  }`}
                >
                  Upload / Record
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-medium text-studio-300 block mb-1">Voice Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Deep Documentary Voice"
                  className="w-full bg-studio-950 border border-studio-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-studio-300 block mb-1">Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full bg-studio-950 border border-studio-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi / Hinglish</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-medium text-studio-300 block mb-1">
                  {mode === "recording" ? "Fallback TTS Voice (for typed text)" : "Base Voice Engine"}
                </label>
                <select
                  value={baseVoiceId}
                  onChange={(e) => setBaseVoiceId(e.target.value)}
                  className="w-full bg-studio-950 border border-studio-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
                >
                  {voices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.engine})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-medium text-studio-300 block mb-1">Style / Gender Tag</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full bg-studio-950 border border-studio-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
                >
                  <option value="Custom">Custom</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Energetic">Energetic</option>
                  <option value="Narrator">Deep Narrator</option>
                </select>
              </div>
            </div>

            {/* Record / Upload Box */}
            {mode === "recording" && (
              <div className="p-4 rounded-xl bg-studio-950/90 border border-studio-700/80 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {!isRecording ? (
                    <button
                      type="button"
                      onClick={handleStartRecording}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30"
                    >
                      <Mic className="w-3.5 h-3.5" />
                      <span>Record from Mic</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleStopRecording}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-red-500 text-white animate-pulse"
                    >
                      <Square className="w-3.5 h-3.5" />
                      <span>Stop ({recordSeconds}s)</span>
                    </button>
                  )}

                  <label className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-studio-850 hover:bg-studio-800 text-studio-200 border border-studio-700 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-accent-cyan" />
                    <span>Upload Audio Sample</span>
                    <input type="file" accept="audio/*,.wav,.mp3,.m4a,.ogg,.webm" className="hidden" onChange={handleFileChange} />
                  </label>
                </div>

                {samplePreviewUrl && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] text-emerald-400 flex items-center gap-1.5">
                      <FileAudio className="w-3.5 h-3.5" />
                      {sampleFileName}
                    </p>
                    <audio controls src={samplePreviewUrl} className="w-full h-8" />
                  </div>
                )}
              </div>
            )}

            {/* Tuning Sliders */}
            <div className="bg-studio-950/70 p-4 rounded-xl border border-studio-800 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-studio-200">
                <Sliders className="w-3.5 h-3.5 text-accent-purple" />
                Voice Tuning
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-studio-400">Speed (Rate)</span>
                  <span className="text-accent-purple font-mono font-bold">{rate.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.6}
                  step={0.05}
                  value={rate}
                  onChange={(e) => setRate(parseFloat(e.target.value))}
                  className="w-full accent-accent-purple h-1.5 bg-studio-800 rounded-lg cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-studio-400">Pitch (Tone)</span>
                  <span className="text-accent-cyan font-mono font-bold">{pitch.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.4}
                  step={0.05}
                  value={pitch}
                  onChange={(e) => setPitch(parseFloat(e.target.value))}
                  className="w-full accent-accent-cyan h-1.5 bg-studio-800 rounded-lg cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-studio-400">Volume</span>
                  <span className="text-white font-mono font-bold">{volume}%</span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={100}
                  step={5}
                  value={volume}
                  onChange={(e) => setVolume(parseInt(e.target.value))}
                  className="w-full accent-white h-1.5 bg-studio-800 rounded-lg cursor-pointer"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-medium text-studio-300 block mb-1">Test Phrase</label>
              <input
                type="text"
                value={testText}
                onChange={(e) => setTestText(e.target.value)}
                className="w-full bg-studio-950 border border-studio-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
              />
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                disabled={!baseVoiceId || playingId === baseVoiceId}
                onClick={() => handlePreviewVoice(baseVoiceId, rate, pitch, volume)}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-studio-850 hover:bg-studio-800 text-studio-200 border border-studio-700 disabled:opacity-50"
              >
                {playingId === baseVoiceId ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                <span>Test Tuning</span>
              </button>

              <button
                type="submit"
                disabled={saving || !name.trim()}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-accent-purple to-accent-indigo text-white shadow-lg shadow-accent-purple/20 disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>{saving ? "Saving..." : "Save Custom Voice"}</span>
              </button>
            </div>
          </form>

          {/* Right: Saved Custom Voices Library (6 cols) */}
          <div className="lg:col-span-6 space-y-4">
            <div className="studio-glass rounded-2xl p-6 border border-studio-700/60 space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-accent-cyan" />
                Saved Custom Voices ({customVoices.length})
              </h3>

              {loading ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-studio-400">
                  <Loader2 className="w-4 h-4 animate-spin text-accent-purple" />
                  Loading voice library...
                </div>
              ) : customVoices.length === 0 ? (
                <div className="py-10 text-center text-xs text-studio-400 border border-dashed border-studio-700 rounded-xl p-6">
                  <Mic className="w-8 h-8 text-studio-600 mx-auto mb-2" />
                  <p className="font-semibold text-studio-300">No custom voices created yet</p>
                  <p className="mt-1">Left side se apna pehla tuned preset ya mic recording save karo.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {customVoices.map((cv) => (
                    <div
                      key={cv.id}
                      className="p-4 rounded-xl bg-studio-950/80 border border-studio-700/70 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-bold text-white">{cv.name}</h4>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent-purple/20 text-accent-purple border border-accent-purple/30">
                              {cv.provider}
                            </span>
                          </div>
                          <p className="text-[11px] text-studio-400 mt-1">
                            Rate: {(cv.rate ?? 1).toFixed(2)}x · Pitch: {(cv.pitch ?? 1).toFixed(2)}x · Vol: {cv.volume ?? 100}% · {cv.language?.toUpperCase()}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handlePreviewVoice(cv.id, 1.0, 1.0, cv.volume ?? 100)}
                            disabled={playingId === cv.id}
                            className="p-2 rounded-lg bg-studio-850 hover:bg-accent-purple text-studio-200 hover:text-white transition-colors"
                            title="Preview Custom Voice"
                          >
                            {playingId === cv.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(cv)}
                            className="p-2 rounded-lg bg-studio-850 hover:bg-red-500/20 text-studio-400 hover:text-red-400 transition-colors"
                            title="Delete Custom Voice"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {cv.sample_url && (
                        <audio
                          controls
                          src={getCustomVoiceSampleUrl(cv.id)}
                          className="w-full h-8"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {!hasHindiNative && (
              <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 text-xs text-amber-200 space-y-1.5">
                <p className="font-bold text-amber-300">Hindi Neural Voice Kaise Enable Karein (Free)?</p>
                <p className="text-[11px] text-amber-200/85">
                  1) Scene Editor mein directly apni Hindi awaz mic se record ya MP3/WAV upload karo (100% offline!).
                </p>
                <p className="text-[11px] text-amber-200/85">
                  2) Ya terminal mein <code className="bg-black/40 px-1.5 py-0.5 rounded">.\.venv\Scripts\pip install edge-tts</code> run karo — usse automatic <strong>Swara (Hindi Female)</strong> aur <strong>Madhur (Hindi Male)</strong> neural voices unlock ho jayenge!
                </p>
              </div>
            )}
          </div>
        </div>
        </div>
      </main>
    </>
  );
}
