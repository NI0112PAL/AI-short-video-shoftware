"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import PromptInput from "@/components/PromptInput";
import {
  generateProjectWizard,
  runDirector,
  fetchTemplates,
  instantiateTemplate,
  submitBulkGeneration,
  fetchBulkStatus,
  fetchBulkBatches,
  cancelBulkBatch,
  retryBulkBatch,
  fetchVoices,
} from "@/lib/api";
import { TemplatePreset, BulkBatch, Voice } from "@/lib/types";
import { VOICE_MODELS, getMatchedGraphicsForVoice, getVoiceModelById } from "@/lib/modelsCatalog";
import {
  Sparkles,
  Wand2,
  Lightbulb,
  CheckCircle2,
  Film,
  Layers,
  ListOrdered,
  Play,
  Loader2,
  XCircle,
  RotateCcw,
  Cpu,
  History,
  ExternalLink,
} from "lucide-react";

export default function GeneratePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"director" | "templates" | "bulk" | "wizard">("director");
  const [isLoading, setIsLoading] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [voices, setVoices] = useState<Voice[]>([]);

  // Director State
  const [directorPrompt, setDirectorPrompt] = useState(
    "Create a 30-second beauty salon advertisement with cinematic visuals and a strong call to action."
  );
  const [directorDuration, setDirectorDuration] = useState(30);
  const [directorLanguage, setDirectorLanguage] = useState("en");
  const [directorVoice, setDirectorVoice] = useState("auto_text");
  const [directorUseOllama, setDirectorUseOllama] = useState(false);

  // Templates State
  const [templates, setTemplates] = useState<TemplatePreset[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);

  // Bulk State
  const [bulkPrompts, setBulkPrompts] = useState(
    "5 Morning Habits of Millionaires\nTop 3 Hidden Travel Gems in Asia\nWhy 90% of Startups Fail in Year One"
  );
  const [bulkDuration, setBulkDuration] = useState(30);
  const [bulkLanguage, setBulkLanguage] = useState("en");
  const [bulkStyle, setBulkStyle] = useState("Cinematic");
  const [bulkAspect, setBulkAspect] = useState("9:16");
  const [bulkVoice, setBulkVoice] = useState("default");
  const [bulkUseOllama, setBulkUseOllama] = useState(false);
  const [bulkBatchId, setBulkBatchId] = useState<string | null>(null);
  const [bulkStatus, setBulkStatus] = useState<BulkBatch | null>(null);
  const [bulkHistory, setBulkHistory] = useState<BulkBatch[]>([]);

  useEffect(() => {
    fetchVoices()
      .then((res) => setVoices(res.voices || []))
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (activeTab === "templates" && templates.length === 0) {
      setLoadingTemplates(true);
      fetchTemplates()
        .then((res) => setTemplates(res.templates || []))
        .catch(console.error)
        .finally(() => setLoadingTemplates(false));
    }
    if (activeTab === "bulk") {
      fetchBulkBatches()
        .then((res) => {
          const list = res.batches || [];
          setBulkHistory(list);
          if (!bulkBatchId && list.length > 0 && list[0].status === "processing") {
            setBulkBatchId(list[0].batch_id);
            setBulkStatus(list[0]);
          }
        })
        .catch(console.error);
    }
  }, [activeTab]);

  // Bulk status polling
  useEffect(() => {
    if (!bulkBatchId) return;
    const poll = async () => {
      try {
        const res = await fetchBulkStatus(bulkBatchId);
        setBulkStatus(res);
        setBulkHistory((prev) => {
          const exists = prev.some((b) => b.batch_id === res.batch_id);
          return exists
            ? prev.map((b) => (b.batch_id === res.batch_id ? res : b))
            : [res, ...prev];
        });
        if (["completed", "cancelled"].includes(res.status)) {
          return true;
        }
      } catch (err) {
        console.error("Bulk poll error:", err);
      }
      return false;
    };

    let stopped = false;
    const interval = setInterval(async () => {
      const done = await poll();
      if (done && !stopped) clearInterval(interval);
    }, 2500);
    poll();
    return () => {
      stopped = true;
      clearInterval(interval);
    };
  }, [bulkBatchId]);

  const handleDirectorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!directorPrompt.trim()) return;
    try {
      setIsLoading(true);
      setErrorMsg(null);
      setFeedbackMsg("Director is orchestrating script, camera motion, and scenes...");
      const res = await runDirector(directorPrompt, directorDuration, directorLanguage, {
        narrator_voice: directorVoice,
        use_ollama: directorUseOllama,
      });
      setFeedbackMsg(`Project "${res.project.title}" created with ${res.scenes.length} scenes! Opening editor...`);
      setIsLoading(false);
      setTimeout(() => {
        router.push(`/editor?id=${res.project.id}`);
      }, 450);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
      setFeedbackMsg(null);
      setIsLoading(false);
    }
  };

  const handleInstantiateTemplate = async (templateId: string) => {
    try {
      setIsLoading(true);
      setErrorMsg(null);
      setFeedbackMsg("Instantiating production template...");
      const res = await instantiateTemplate(templateId);
      setFeedbackMsg(`Template "${res.project.title}" ready! Opening editor...`);
      setIsLoading(false);
      setTimeout(() => {
        router.push(`/editor?id=${res.project.id}`);
      }, 450);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
      setFeedbackMsg(null);
      setIsLoading(false);
    }
  };

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = bulkPrompts.split("\n").map((p) => p.trim()).filter(Boolean);
    if (lines.length === 0) return;

    try {
      setIsLoading(true);
      setErrorMsg(null);
      const res = await submitBulkGeneration({
        prompts: lines,
        duration: bulkDuration,
        language: bulkLanguage,
        aspect_ratio: bulkAspect,
        style: bulkStyle,
        narrator_voice: bulkVoice,
        use_ollama: bulkUseOllama,
      });
      setBulkBatchId(res.batch_id);
      setBulkStatus(res);
      setFeedbackMsg(res.message || `Batch #${res.batch_id} started: ${res.total_items} videos queued.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelBatch = async (batchId: string) => {
    try {
      setErrorMsg(null);
      await cancelBulkBatch(batchId);
      const updated = await fetchBulkStatus(batchId);
      setBulkStatus(updated);
      setFeedbackMsg(`Batch #${batchId} cancelled.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const handleRetryBatch = async (batchId: string) => {
    try {
      setErrorMsg(null);
      const updated = await retryBulkBatch(batchId);
      setBulkBatchId(batchId);
      setBulkStatus(updated);
      setFeedbackMsg(`Retrying failed/cancelled items in batch #${batchId}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const handleWizardSubmit = async (formData: any) => {
    try {
      setIsLoading(true);
      setErrorMsg(null);
      setFeedbackMsg("Generating structured script and storyboard...");
      const res = await generateProjectWizard(formData);
      setFeedbackMsg(`Project created! Opening studio editor...`);
      setIsLoading(false);
      setTimeout(() => {
        router.push(`/editor?id=${res.project.id}`);
      }, 450);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
      setFeedbackMsg(null);
      setIsLoading(false);
    }
  };

  return (
    <>
      <Navbar
        title="AI Video Creation Hub"
        subtitle="Prompt-to-Video Director, Reusable Templates Gallery, and Unlimited Bulk Queue"
      />

      <main className="ml-64 flex-1">
        <div className="max-w-6xl mx-auto px-8 py-8 space-y-6">
          {/* Navigation Tabs (Minimalist Segmented Bar) */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.06]">
            <button
              onClick={() => setActiveTab("director")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${activeTab === "director"
                  ? "bg-white text-[#090a0f] shadow-sm"
                  : "text-studio-400 hover:text-white hover:bg-white/[0.04]"
                }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>AI Director</span>
            </button>

            <button
              onClick={() => setActiveTab("templates")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${activeTab === "templates"
                  ? "bg-white text-[#090a0f] shadow-sm"
                  : "text-studio-400 hover:text-white hover:bg-white/[0.04]"
                }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Templates (8)</span>
            </button>

            <button
              onClick={() => setActiveTab("bulk")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${activeTab === "bulk"
                  ? "bg-white text-[#090a0f] shadow-sm"
                  : "text-studio-400 hover:text-white hover:bg-white/[0.04]"
                }`}
            >
              <ListOrdered className="w-3.5 h-3.5" />
              <span>Bulk Queue</span>
            </button>

            <button
              onClick={() => setActiveTab("wizard")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${activeTab === "wizard"
                  ? "bg-white text-[#090a0f] shadow-sm"
                  : "text-studio-400 hover:text-white hover:bg-white/[0.04]"
                }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Wizard</span>
            </button>
          </div>

          {/* Feedback Message Toast */}
          {feedbackMsg && (
            <div className="p-4 rounded-xl bg-accent-purple/10 border border-accent-purple/30 flex items-center gap-3 text-purple-200 text-xs font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-accent-purple" />
              <span>{feedbackMsg}</span>
            </div>
          )}

          {/* Inline Error Toast */}
          {errorMsg && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-between gap-3 text-red-200 text-xs font-medium">
              <div className="flex items-center gap-2.5">
                <XCircle className="w-4 h-4 shrink-0 text-red-400" />
                <span>{errorMsg}</span>
              </div>
              <button onClick={() => setErrorMsg(null)} className="text-red-300 hover:text-white text-[11px] underline">
                Dismiss
              </button>
            </div>
          )}

          {/* TAB 1: AI DIRECTOR */}
          {activeTab === "director" && (
            <div className="space-y-6">
              <div className="studio-glass rounded-2xl p-6 border border-studio-700/60 relative">
                <h3 className="text-base font-bold text-white mb-1 flex items-center gap-2">
                  <Wand2 className="w-5 h-5 text-accent-purple" />
                  Prompt-to-Video Director
                </h3>
                <p className="text-xs text-studio-400 mb-5 leading-relaxed">
                  Describe the short in natural language. The orchestrator plans hook scenes, narration scripts, camera motion, color grading, and ducked background music.
                </p>

                <form onSubmit={handleDirectorSubmit} className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-studio-300 block mb-1.5">
                      Creative Brief / Prompt
                    </label>
                    <textarea
                      rows={4}
                      value={directorPrompt}
                      onChange={(e) => setDirectorPrompt(e.target.value)}
                      placeholder="E.g. Create a 30-second beauty salon advertisement with cinematic visuals and a strong call to action."
                      className="w-full bg-studio-950/80 border border-studio-700 rounded-xl px-4 py-3 text-xs text-white placeholder-studio-500 focus:outline-none focus:border-accent-purple transition-all resize-none font-medium leading-relaxed"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-medium text-studio-300 block mb-1.5">
                        Target Duration: {directorDuration}s
                      </label>
                      <input
                        type="range"
                        min={15}
                        max={60}
                        step={5}
                        value={directorDuration}
                        onChange={(e) => setDirectorDuration(parseInt(e.target.value))}
                        className="w-full accent-accent-purple cursor-pointer h-2 bg-studio-800 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-medium text-studio-300 block mb-1.5">
                        Language
                      </label>
                      <select
                        value={directorLanguage}
                        onChange={(e) => setDirectorLanguage(e.target.value)}
                        className="w-full bg-studio-950/80 border border-studio-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
                      >
                        <option value="en">English (Offline / Neural TTS compatible)</option>
                        <option value="hi">Hindi (हिन्दी · Custom voice supported)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-studio-300 block mb-1.5">
                        Narrator Voice Model
                      </label>
                      <select
                        value={directorVoice}
                        onChange={(e) => setDirectorVoice(e.target.value)}
                        className="w-full bg-studio-950/80 border border-white/[0.1] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
                      >
                        <option value="auto_text">✨ Auto (Match Voice From Lyrics / Text)</option>
                        <option value="default">Auto (Default Model)</option>
                        <optgroup label="Adult Male Models">
                          {VOICE_MODELS.filter((m) => m.category === "male").map((m) => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                          ))}
                        </optgroup>
                        <optgroup label="Adult Female Models">
                          {VOICE_MODELS.filter((m) => m.category === "female").map((m) => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                          ))}
                        </optgroup>
                        <optgroup label="Child Models (Male & Female)">
                          {VOICE_MODELS.filter((m) => m.age_group === "child").map((m) => (
                            <option key={m.id} value={m.id}>{m.name} [{m.category_label}]</option>
                          ))}
                        </optgroup>
                        <optgroup label="Senior Citizen Models (Male & Female)">
                          {VOICE_MODELS.filter((m) => m.age_group === "senior").map((m) => (
                            <option key={m.id} value={m.id}>{m.name} [{m.category_label}]</option>
                          ))}
                        </optgroup>
                        {voices.filter((v) => v.is_custom).length > 0 && (
                          <optgroup label="Your Custom Voices">
                            {voices.filter((v) => v.is_custom).map((v) => (
                              <option key={v.id} value={v.id}>★ {v.name}</option>
                            ))}
                          </optgroup>
                        )}
                      </select>
                      {directorVoice === "auto_text" ? (
                        <p className="text-[10px] text-emerald-300 mt-1">
                          Auto-matches Boy, Girl, Male, Female & Senior Citizen voices from dialogue text!
                        </p>
                      ) : getVoiceModelById(directorVoice) ? (
                        <p className="text-[10px] text-accent-cyan mt-1">
                          Auto-matched Graphics: <strong>{getMatchedGraphicsForVoice(directorVoice).name}</strong>
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-2 text-xs text-studio-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={directorUseOllama}
                        onChange={(e) => setDirectorUseOllama(e.target.checked)}
                        className="w-4 h-4 rounded text-accent-purple bg-studio-950 border-studio-700"
                      />
                      <Cpu className="w-3.5 h-3.5 text-accent-indigo" />
                      <span>Use Local Ollama AI (auto-fallback to offline templates)</span>
                    </label>

                    <button
                      type="submit"
                      disabled={isLoading || !directorPrompt.trim()}
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-accent-purple to-accent-indigo text-white shadow-lg shadow-accent-purple/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Directing Project...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>Run AI Director</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* TAB 2: TEMPLATES GALLERY */}
          {activeTab === "templates" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Production-Ready Video Templates</h3>
                  <p className="text-xs text-studio-400">
                    Pre-configured with industry-standard pacing, camera motions, color grading, and subtitle styles.
                  </p>
                </div>
              </div>

              {loadingTemplates ? (
                <div className="py-12 flex items-center justify-center gap-2 text-studio-400 text-xs">
                  <Loader2 className="w-4 h-4 animate-spin text-accent-purple" />
                  <span>Loading template catalog...</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {templates.map((tpl) => {
                    const sceneCount = tpl.scenes?.length ?? tpl.scene_count ?? 0;
                    return (
                      <div
                        key={tpl.id}
                        className="studio-glass rounded-2xl p-5 border border-studio-700/70 hover:border-accent-purple/50 transition-all flex flex-col justify-between space-y-4"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-accent-purple/20 text-accent-purple border border-accent-purple/30">
                              {tpl.category}
                            </span>
                            <span className="text-[10px] text-studio-400 font-mono">
                              {tpl.duration || 30}s · {tpl.aspect_ratio}
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-white mb-1">{tpl.name}</h4>
                          <p className="text-xs text-studio-300 leading-relaxed mb-3">
                            {tpl.description}
                          </p>
                          <div className="flex flex-wrap gap-1.5 text-[10px] text-studio-400">
                            <span className="bg-studio-900 px-2 py-0.5 rounded border border-studio-800">
                              {sceneCount} Scenes
                            </span>
                            <span className="bg-studio-900 px-2 py-0.5 rounded border border-studio-800">
                              Color: {tpl.color_preset}
                            </span>
                            <span className="bg-studio-900 px-2 py-0.5 rounded border border-studio-800">
                              Style: {tpl.subtitle_style || "social_bold"}
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => handleInstantiateTemplate(tpl.id)}
                          disabled={isLoading}
                          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold bg-studio-850 hover:bg-accent-purple text-studio-200 hover:text-white border border-studio-700 hover:border-transparent transition-all shadow-sm"
                        >
                          <Film className="w-3.5 h-3.5" />
                          <span>Use This Template</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: BULK GENERATOR */}
          {activeTab === "bulk" && (
            <div className="space-y-6">
              <div className="studio-glass rounded-2xl p-6 border border-studio-700/60 space-y-5">
                <div>
                  <h3 className="text-base font-bold text-white mb-1 flex items-center gap-2">
                    <ListOrdered className="w-5 h-5 text-accent-indigo" />
                    Unlimited Bulk Video Automation (Persistent Queue)
                  </h3>
                  <p className="text-xs text-studio-400 leading-relaxed">
                    Queue as many short videos as you want (one prompt per line). Batches are saved in SQLite and rendered strictly <strong>1 CPU job at a time</strong> to keep memory safe on 8 GB RAM systems.
                  </p>
                </div>

                <form onSubmit={handleBulkSubmit} className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-studio-300 block mb-1">
                      Topics / Prompts (One video per line)
                    </label>
                    <textarea
                      rows={5}
                      value={bulkPrompts}
                      onChange={(e) => setBulkPrompts(e.target.value)}
                      className="w-full bg-studio-950/80 border border-studio-700 rounded-xl px-4 py-3 text-xs text-white placeholder-studio-500 focus:outline-none focus:border-accent-purple transition-all resize-none font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label className="text-[11px] text-studio-400 block mb-1">Duration</label>
                      <select
                        value={bulkDuration}
                        onChange={(e) => setBulkDuration(Number(e.target.value))}
                        className="w-full bg-studio-950 border border-studio-700 rounded-xl px-2.5 py-2 text-xs text-white"
                      >
                        <option value={15}>15s</option>
                        <option value={30}>30s</option>
                        <option value={45}>45s</option>
                        <option value={60}>60s</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-studio-400 block mb-1">Language</label>
                      <select
                        value={bulkLanguage}
                        onChange={(e) => setBulkLanguage(e.target.value)}
                        className="w-full bg-studio-950 border border-studio-700 rounded-xl px-2.5 py-2 text-xs text-white"
                      >
                        <option value="en">English</option>
                        <option value="hi">Hindi</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-studio-400 block mb-1">Style</label>
                      <select
                        value={bulkStyle}
                        onChange={(e) => setBulkStyle(e.target.value)}
                        className="w-full bg-studio-950 border border-studio-700 rounded-xl px-2.5 py-2 text-xs text-white"
                      >
                        <option value="Cinematic">Cinematic</option>
                        <option value="Educational">Educational</option>
                        <option value="Motivational">Motivational</option>
                        <option value="Tech Story">Tech Story</option>
                        <option value="Documentary">Documentary</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-studio-400 block mb-1">Voice</label>
                      <select
                        value={bulkVoice}
                        onChange={(e) => setBulkVoice(e.target.value)}
                        className="w-full bg-studio-950 border border-studio-700 rounded-xl px-2.5 py-2 text-xs text-white"
                      >
                        <option value="default">Auto Default</option>
                        {voices.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.is_custom ? `★ ${v.name}` : v.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-4 text-xs text-studio-300">
                      <select
                        value={bulkAspect}
                        onChange={(e) => setBulkAspect(e.target.value)}
                        className="bg-studio-950 border border-studio-700 rounded-xl px-2.5 py-1.5 text-xs text-white"
                      >
                        <option value="9:16">9:16 Vertical Shorts</option>
                        <option value="16:9">16:9 Landscape</option>
                      </select>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={bulkUseOllama}
                          onChange={(e) => setBulkUseOllama(e.target.checked)}
                          className="rounded text-accent-purple bg-studio-950 border-studio-700"
                        />
                        <span>Use Ollama for unique scripts</span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-accent-purple hover:bg-accent-purple/90 text-white shadow-lg shadow-accent-purple/20 transition-all"
                    >
                      <Play className="w-4 h-4" />
                      <span>Start Bulk Generation</span>
                    </button>
                  </div>
                </form>

                {bulkStatus && (
                  <div className="p-4 rounded-xl bg-studio-900 border border-studio-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-white">
                        Batch #{bulkStatus.batch_id} ·{" "}
                        <span className="uppercase text-accent-cyan">{bulkStatus.status}</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-studio-400">
                          {bulkStatus.completed_items} / {bulkStatus.total_items} Done
                          {bulkStatus.failed_items > 0 ? ` · ${bulkStatus.failed_items} Failed` : ""}
                        </span>
                        {["queued", "processing"].includes(bulkStatus.status) && (
                          <button
                            onClick={() => handleCancelBatch(bulkStatus.batch_id)}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 text-[11px]"
                          >
                            <XCircle className="w-3 h-3" />
                            Cancel
                          </button>
                        )}
                        {(bulkStatus.failed_items > 0 || bulkStatus.cancelled_items > 0) && (
                          <button
                            onClick={() => handleRetryBatch(bulkStatus.batch_id)}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[11px]"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Retry Failed
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="w-full bg-studio-800 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-accent-purple h-full transition-all duration-500"
                        style={{
                          width: `${(bulkStatus.completed_items / (bulkStatus.total_items || 1)) * 100}%`,
                        }}
                      />
                    </div>

                    <div className="space-y-1.5 text-xs">
                      {bulkStatus.items?.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-studio-950/60 border border-studio-800"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-studio-200 truncate">{item.prompt}</p>
                            {item.error && (
                              <p className="text-[10px] text-red-400 truncate mt-0.5">{item.error}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {item.project_id && (
                              <Link
                                href={`/editor?id=${item.project_id}`}
                                className="text-[10px] text-accent-purple hover:underline flex items-center gap-0.5"
                              >
                                <span>Edit</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </Link>
                            )}
                            <span
                              className={`text-[10px] font-bold uppercase ${item.status === "completed"
                                  ? "text-emerald-400"
                                  : item.status === "generating"
                                    ? "text-accent-cyan animate-pulse"
                                    : item.status === "failed"
                                      ? "text-red-400"
                                      : "text-studio-400"
                                }`}
                            >
                              {item.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Persistent Batch History */}
                {bulkHistory.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-studio-800">
                    <h4 className="text-xs font-bold text-studio-300 flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-accent-indigo" />
                      Previous Bulk Batches ({bulkHistory.length})
                    </h4>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {bulkHistory.map((b) => (
                        <button
                          key={b.batch_id}
                          type="button"
                          onClick={() => {
                            setBulkBatchId(b.batch_id);
                            setBulkStatus(b);
                          }}
                          className={`w-full text-left flex items-center justify-between px-3 py-2 rounded-lg text-xs border transition-colors ${bulkStatus?.batch_id === b.batch_id
                              ? "bg-studio-850 border-accent-purple/40 text-white"
                              : "bg-studio-950/60 border-studio-800 text-studio-300 hover:bg-studio-850/60"
                            }`}
                        >
                          <span className="font-mono">
                            #{b.batch_id} · {b.total_items} videos ({b.aspect_ratio}, {b.style})
                          </span>
                          <span className="text-[10px] uppercase text-studio-400">
                            {b.completed_items}/{b.total_items} · {b.status}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: CLASSIC WIZARD */}
          {activeTab === "wizard" && (
            <div className="space-y-6">
              <PromptInput onSubmit={handleWizardSubmit} isLoading={isLoading} />
            </div>
          )}

          {/* Pro-Tips Footer */}
          <div className="p-5 rounded-2xl bg-studio-900/60 border border-studio-800 text-xs text-studio-400 space-y-2">
            <div className="flex items-center gap-2 text-studio-200 font-semibold">
              <Lightbulb className="w-4 h-4 text-accent-amber" />
              AI Shorts Studio Architecture
            </div>
            <ul className="list-disc pl-5 space-y-1 text-studio-400">
              <li>
                <strong>Custom Voices:</strong> Use <Link href="/voices" className="text-accent-cyan hover:underline">Voice Studio</Link> to save tuned pitch/speed presets or upload/record your own audio.
              </li>
              <li>
                <strong>BGM Ducking:</strong> When voice narration plays, background music automatically attenuates under speech for broadcast clarity.
              </li>
              <li>
                <strong>Safe Area Margins:</strong> 18% bottom safe margin ensures TikTok/Reels captions are never obscured by platform buttons.
              </li>
            </ul>
          </div>
        </div>
      </main>
    </>
  );
}
