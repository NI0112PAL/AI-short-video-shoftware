"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import SceneEditor from "@/components/SceneEditor";
import TimelineEditor from "@/components/TimelineEditor";
import VideoPreview from "@/components/VideoPreview";
import VoiceSelector from "@/components/VoiceSelector";
import RenderProgress from "@/components/RenderProgress";
import { Project, Scene, Job, MediaItem, AudioTrackItem } from "@/lib/types";
import { GRAPHICS_MODELS, getGraphicsModelById } from "@/lib/modelsCatalog";
import { renderProjectInBrowser } from "@/lib/browserRenderer";
import {
  fetchProjects,
  fetchProject,
  fetchScenes,
  updateProject,
  updateScene,
  createScene,
  deleteScene,
  reorderScenes,
  triggerRender,
  fetchJob,
  fetchMediaLibrary,
  deleteMediaItem,
  fetchAudioTracks,
  uploadAudioTrack,
  getMediaFileUrl,
} from "@/lib/api";
import {
  Play,
  Sparkles,
  Plus,
  Loader2,
  Sliders,
  Film,
  Music,
  Type,
  Palette,
  Upload,
  Trash2,
  X,
} from "lucide-react";

function EditorContent() {
  const searchParams = useSearchParams();
  const projectIdParam = searchParams.get("id");

  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [selectedSceneIdx, setSelectedSceneIdx] = useState<number>(0);
  const [activeJob, setActiveJob] = useState<Job | null>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [renderNotice, setRenderNotice] = useState<string | null>(null);
  const [browserVideoUrl, setBrowserVideoUrl] = useState<string>("");

  // Media Library Modal
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [targetSceneIdxForMedia, setTargetSceneIdxForMedia] = useState<number | null>(null);
  const [mediaLibrary, setMediaLibrary] = useState<MediaItem[]>([]);
  const [audioTracks, setAudioTracks] = useState<AudioTrackItem[]>([]);
  const [loadingMedia, setLoadingMedia] = useState(false);

  // Load project & scenes
  const loadProjectData = async (projId: string) => {
    try {
      const [proj, scns] = await Promise.all([
        fetchProject(projId),
        fetchScenes(projId),
      ]);
      setCurrentProject(proj);
      setScenes(scns);
      setSelectedSceneIdx(0);
    } catch (err) {
      console.error("Failed to load project:", err);
    }
  };

  useEffect(() => {
    fetchProjects().then((list) => {
      setProjects(list);
      if (projectIdParam) {
        loadProjectData(projectIdParam);
      } else if (list.length > 0) {
        loadProjectData(list[0].id);
      }
    });

    fetchAudioTracks().then((res) => {
      setAudioTracks(res.tracks || []);
    }).catch(console.error);
  }, [projectIdParam]);

  // Polling for active render job
  useEffect(() => {
    if (!activeJob || activeJob.status === "completed" || activeJob.status === "failed") {
      return;
    }

    const interval = setInterval(async () => {
      try {
        const updated = await fetchJob(activeJob.id);
        setActiveJob(updated);
        if (updated.status === "completed") {
          setIsRendering(false);
          if (currentProject) {
            fetchProject(currentProject.id).then(setCurrentProject);
          }
        } else if (updated.status === "failed") {
          setIsRendering(false);
        }
      } catch (err) {
        console.error("Failed to poll job:", err);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [activeJob, currentProject]);

  const handleUpdateProject = async (data: Partial<Project>) => {
    if (!currentProject) return;
    const updated = { ...currentProject, ...data };
    setCurrentProject(updated);
    try {
      await updateProject(currentProject.id, data);
    } catch (err) {
      console.error("Failed to update project:", err);
    }
  };

  const handleUpdateScene = async (sceneId: string, data: Partial<Scene>) => {
    setScenes((prev) =>
      prev.map((s) => (s.id === sceneId ? { ...s, ...data } : s))
    );
    try {
      await updateScene(sceneId, data);
    } catch (err) {
      console.error("Failed to auto-save scene:", err);
    }
  };

  const handleAddScene = async () => {
    if (!currentProject) return;
    const newSceneNum = scenes.length + 1;
    try {
      const newScene = await createScene(currentProject.id, {
        scene_number: newSceneNum,
        duration_seconds: 5.0,
        dialogue: `Scene ${newSceneNum} narration.`,
        visual_prompt: `Visual concept for scene ${newSceneNum}`,
        camera_movement: "slow_zoom",
        transition: "fade",
        color_preset: currentProject.color_preset || "none",
        crop_mode: "cover",
      });
      setScenes((prev) => [...prev, newScene]);
      setSelectedSceneIdx(scenes.length);
    } catch (err) {
      alert("Failed to add scene: " + err);
    }
  };

  const handleDeleteScene = async (sceneId: string) => {
    if (scenes.length <= 1) {
      alert("A video must have at least one scene.");
      return;
    }
    if (!confirm("Delete this scene?")) return;
    try {
      await deleteScene(sceneId);
      setScenes((prev) => prev.filter((s) => s.id !== sceneId));
      setSelectedSceneIdx(0);
    } catch (err) {
      alert("Failed to delete scene: " + err);
    }
  };

  const handleMoveScene = async (index: number, direction: "up" | "down") => {
    if (!currentProject) return;
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= scenes.length) return;

    const reordered = [...scenes];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    // Update scene_numbers locally
    const updatedScenes = reordered.map((s, idx) => ({ ...s, scene_number: idx + 1 }));
    setScenes(updatedScenes);
    setSelectedSceneIdx(targetIndex);

    try {
      const sceneIds = updatedScenes.map((s) => s.id);
      await reorderScenes(currentProject.id, sceneIds);
    } catch (err) {
      console.error("Failed to reorder scenes:", err);
      // Revert if error
      loadProjectData(currentProject.id);
    }
  };

  const handleOpenMediaLibrary = async (sceneIndex: number) => {
    setTargetSceneIdxForMedia(sceneIndex);
    setIsMediaModalOpen(true);
    setLoadingMedia(true);
    try {
      const res = await fetchMediaLibrary();
      setMediaLibrary(res.media || []);
    } catch (err) {
      console.error("Failed to load media library:", err);
    } finally {
      setLoadingMedia(false);
    }
  };

  const handleSelectMediaItem = (item: MediaItem) => {
    if (targetSceneIdxForMedia === null) return;
    const targetScene = scenes[targetSceneIdxForMedia];
    if (targetScene) {
      handleUpdateScene(targetScene.id, { media_path: item.path });
    }
    setIsMediaModalOpen(false);
  };

  const handleDeleteMediaAsset = async (item: MediaItem, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!item.id) return;
    if (!confirm(`Delete "${item.filename || item.name}" from media library?`)) return;
    try {
      await deleteMediaItem(item.id);
      setMediaLibrary((prev) => prev.filter((m) => m.id !== item.id));
    } catch (err) {
      alert("Failed to delete media: " + err);
    }
  };

  const handleUploadBgm = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await uploadAudioTrack(file);
      setAudioTracks((prev) => [uploaded, ...prev]);
      handleUpdateProject({ has_bgm: true, bgm_track: uploaded.filename });
    } catch (err) {
      alert("BGM upload failed: " + err);
    }
  };

  const handleApplyGraphicsModel = async (graphicsId: string) => {
    const gm = getGraphicsModelById(graphicsId);
    if (!gm || !currentProject) return;
    await handleUpdateProject({
      color_preset: gm.color_preset,
      subtitle_style: gm.subtitle_style,
    });
    // Also smoothly update scenes' color preset + camera movement + transition
    const updatedScenes = scenes.map((s) => ({
      ...s,
      color_preset: gm.color_preset,
      camera_movement: gm.camera_movement,
      transition: gm.transition,
    }));
    setScenes(updatedScenes);
    for (const sc of updatedScenes) {
      updateScene(sc.id, {
        color_preset: gm.color_preset,
        camera_movement: gm.camera_movement,
        transition: gm.transition,
      }).catch(() => {});
    }
    setRenderNotice(`Applied Graphics Model "${gm.name}" — color, motion, and captions synced!`);
    setTimeout(() => setRenderNotice(null), 3500);
  };

  const handleStartRender = async () => {
    if (!currentProject) return;
    setRenderNotice(null);
    setIsRendering(true);
    setBrowserVideoUrl("");
    try {
      // Try FastAPI/FFmpeg backend first (produces H.264/AAC MP4 with audio!)
      const job = await triggerRender(currentProject.id);
      setActiveJob(job);
    } catch {
      // Automatic fallback: Render a REAL playable video right in the browser!
      try {
        setRenderNotice("Backend offline — rendering real playable video directly in your browser (WebM + captions + motion)...");
        const res = await renderProjectInBrowser(currentProject, scenes, (pct, msg) => {
          setActiveJob({
            id: "browser_render",
            project_id: currentProject.id,
            job_type: "browser_render",
            status: pct >= 100 ? "completed" : "running",
            progress: pct,
            message: msg,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        });
        setBrowserVideoUrl(res.url);
        setRenderNotice("Video ready! Play preview above or click Download Video (.webm). For H.264 MP4 + neural Hindi voice muxing, start the local backend.");
      } catch (err) {
        setRenderNotice(err instanceof Error ? err.message : String(err));
      } finally {
        setIsRendering(false);
      }
    }
  };

  if (!currentProject && projects.length === 0) {
    return (
      <>
        <Navbar title="Studio Editor" />
        <main className="ml-64 p-8 text-center">
          <div className="studio-glass rounded-2xl p-12 max-w-md mx-auto border border-studio-700/60">
            <Film className="w-10 h-10 text-accent-purple mx-auto mb-3" />
            <h3 className="text-base font-bold text-white mb-2">No Active Projects</h3>
            <p className="text-xs text-studio-400 mb-4">
              Please create or generate a project first to use the video editor.
            </p>
            <a
              href="/generate"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-accent-purple text-white shadow-md shadow-accent-purple/20"
            >
              <Sparkles className="w-4 h-4" />
              <span>Generate First Short</span>
            </a>
          </div>
        </main>
      </>
    );
  }

  const isRendered = currentProject?.status === "rendered";

  return (
    <>
      <Navbar
        title={currentProject?.title || "Studio Editor"}
        subtitle={`${currentProject?.aspect_ratio} · ${currentProject?.style} · ${scenes.length} Scenes`}
        actionButton={
          <div className="flex items-center gap-2">
            {projects.length > 1 && (
              <select
                value={currentProject?.id || ""}
                onChange={(e) => loadProjectData(e.target.value)}
                className="bg-studio-900 border border-studio-700/80 rounded-xl px-3 py-2 text-xs text-studio-200 max-w-[180px] focus:outline-none focus:border-accent-purple"
                title="Switch Project"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
            <button
              onClick={handleStartRender}
              disabled={isRendering || scenes.length === 0}
              className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-accent-purple to-accent-indigo hover:from-accent-purple/90 hover:to-accent-indigo/90 text-white shadow-lg shadow-accent-purple/25 transition-all disabled:opacity-50 hover:scale-[1.02] active:scale-[0.98]"
            >
              {isRendering ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Rendering...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Render Video</span>
                </>
              )}
            </button>
          </div>
        }
      />

      <main className="ml-64 flex flex-col flex-1">
        {/* Main Editor Work Area: Left Scene List, Right Sticky Preview & Settings */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 items-start">
          {/* Left Column: Scene List & Cards (7 cols) */}
          <div className="lg:col-span-7 p-6 space-y-4 border-r border-white/[0.06]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-studio-300">
                Scenes Sequence ({scenes.length})
              </h3>
              <button
                onClick={handleAddScene}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-studio-850 hover:bg-studio-800 text-accent-purple text-xs font-semibold transition-colors border border-studio-700/60"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Scene</span>
              </button>
            </div>

            {/* Scene List */}
            <div className="space-y-3">
              {scenes.map((scene, idx) => (
                <SceneEditor
                  key={scene.id || idx}
                  scene={scene}
                  isSelected={idx === selectedSceneIdx}
                  canMoveUp={idx > 0}
                  canMoveDown={idx < scenes.length - 1}
                  onSelect={() => setSelectedSceneIdx(idx)}
                  onUpdate={(data) => handleUpdateScene(scene.id, data)}
                  onDelete={() => handleDeleteScene(scene.id)}
                  onMoveUp={() => handleMoveScene(idx, "up")}
                  onMoveDown={() => handleMoveScene(idx, "down")}
                  onOpenMediaLibrary={() => handleOpenMediaLibrary(idx)}
                />
              ))}
            </div>
          </div>

          {/* Right Column: Sticky Live Video Preview Player & Inspector Settings (5 cols) */}
          <div className="lg:col-span-5 p-6 lg:sticky lg:top-16 lg:max-h-[calc(100vh-4rem)] overflow-y-auto bg-white/[0.015] flex flex-col gap-5">
            {/* Render Notice / Status Banner (Always visible right at top!) */}
            {renderNotice && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200 flex items-start justify-between gap-2.5">
                <p className="leading-relaxed">{renderNotice}</p>
                <button
                  onClick={() => setRenderNotice(null)}
                  className="text-amber-300 hover:text-white shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Browser-Rendered Playable Video Result */}
            {browserVideoUrl && (
              <div className="studio-glass rounded-2xl p-3 border border-emerald-500/30 space-y-2.5">
                <video
                  src={browserVideoUrl}
                  controls
                  autoPlay
                  loop
                  className="w-full max-h-[380px] rounded-xl bg-black object-contain"
                />
                <a
                  href={browserVideoUrl}
                  download={`${(currentProject?.title || "ai_short").replace(/[^a-zA-Z0-9_-]+/g, "_")}.webm`}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition-colors"
                >
                  <span>Download Rendered Video (.webm)</span>
                </a>
              </div>
            )}

            {/* Live Video Preview Box */}
            <div className="flex flex-col items-center justify-center">
              {currentProject && (
                <VideoPreview
                  projectId={currentProject.id}
                  isRendered={isRendered}
                  scenes={scenes}
                  aspectRatio={currentProject.aspect_ratio}
                  activeSceneIndex={selectedSceneIdx}
                  subtitleStyle={currentProject.subtitle_style || "social_bold"}
                  onSceneChange={(idx) => setSelectedSceneIdx(idx)}
                />
              )}
            </div>

            {/* Active Render Progress Bar Component */}
            {activeJob && activeJob.id !== "browser_render" && (
              <RenderProgress
                job={activeJob}
                projectId={currentProject?.id || ""}
                onDismiss={() => setActiveJob(null)}
              />
            )}
            {activeJob && activeJob.id === "browser_render" && activeJob.status === "running" && (
              <div className="studio-glass rounded-xl p-3.5 border border-white/[0.08] space-y-2 text-xs">
                <div className="flex justify-between text-studio-200">
                  <span>{activeJob.message}</span>
                  <span className="font-mono font-bold text-accent-purple">{activeJob.progress}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-studio-900 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-accent-purple to-accent-indigo transition-all duration-200"
                    style={{ width: `${activeJob.progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Project Inspector & Global Styling Controls */}
            {currentProject && (
              <div className="studio-glass rounded-2xl p-4 border border-studio-700/60 space-y-4">
                <div className="flex items-center justify-between border-b border-studio-800 pb-2">
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-accent-purple" />
                    Project Audio & Style Settings
                  </h4>
                  <span className="text-[10px] text-studio-400 font-mono">
                    {currentProject.aspect_ratio}
                  </span>
                </div>

                {/* Narrator Voice, Speed & Pitch */}
                <div className="space-y-3">
                  <VoiceSelector
                    selectedVoice={currentProject.narrator_voice}
                    language={currentProject.language}
                    speechRate={currentProject.speech_rate || 1.0}
                    speechPitch={currentProject.speech_pitch || 1.0}
                    onSelectVoice={(voiceId) => handleUpdateProject({ narrator_voice: voiceId })}
                    onMatchGraphics={handleApplyGraphicsModel}
                  />

                  {/* Graphics Model Quick Picker */}
                  <div>
                    <label className="text-[11px] font-medium text-studio-300 flex items-center gap-1 mb-1">
                      <Film className="w-3 h-3 text-accent-cyan" />
                      Graphics Model (Syncs Look & Motion)
                    </label>
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) handleApplyGraphicsModel(e.target.value);
                      }}
                      className="w-full bg-studio-900 border border-white/[0.08] rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-accent-purple"
                    >
                      <option value="">Choose a Graphics Model to apply...</option>
                      {GRAPHICS_MODELS.map((gm) => (
                        <option key={gm.id} value={gm.id}>
                          {gm.name} ({gm.category})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {/* Speech Rate Slider */}
                    <div className="bg-studio-900/60 p-2.5 rounded-xl border border-studio-800">
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-studio-300">Speed</span>
                        <span className="text-accent-purple font-mono font-bold">
                          {(currentProject.speech_rate || 1.0).toFixed(2)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.75}
                        max={1.5}
                        step={0.05}
                        value={currentProject.speech_rate || 1.0}
                        onChange={(e) => handleUpdateProject({ speech_rate: parseFloat(e.target.value) })}
                        className="w-full accent-accent-purple cursor-pointer h-1.5 bg-studio-750 rounded-lg"
                      />
                    </div>

                    {/* Speech Pitch Slider */}
                    <div className="bg-studio-900/60 p-2.5 rounded-xl border border-studio-800">
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-studio-300">Pitch</span>
                        <span className="text-accent-cyan font-mono font-bold">
                          {(currentProject.speech_pitch || 1.0).toFixed(2)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.7}
                        max={1.4}
                        step={0.05}
                        value={currentProject.speech_pitch || 1.0}
                        onChange={(e) => handleUpdateProject({ speech_pitch: parseFloat(e.target.value) })}
                        className="w-full accent-accent-cyan cursor-pointer h-1.5 bg-studio-750 rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                {/* Global Color Preset */}
                <div>
                  <label className="text-[11px] font-medium text-studio-300 flex items-center gap-1 mb-1.5">
                    <Palette className="w-3.5 h-3.5 text-pink-400" />
                    Default Color Grade
                  </label>
                  <select
                    value={currentProject.color_preset || "none"}
                    onChange={(e) => handleUpdateProject({ color_preset: e.target.value })}
                    className="w-full bg-studio-900 border border-studio-750 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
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

                {/* Subtitle Style Preset & Toggle */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-medium text-studio-300 flex items-center gap-1">
                      <Type className="w-3.5 h-3.5 text-accent-cyan" />
                      Captions & Subtitle Preset
                    </label>
                    <label className="flex items-center gap-1.5 text-[11px] text-studio-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={currentProject.has_subtitles}
                        onChange={(e) => handleUpdateProject({ has_subtitles: e.target.checked })}
                        className="rounded border-studio-700 text-accent-purple focus:ring-0"
                      />
                      <span>Burn Captions</span>
                    </label>
                  </div>
                  <select
                    value={currentProject.subtitle_style || "social_bold"}
                    onChange={(e) => handleUpdateProject({ subtitle_style: e.target.value })}
                    className="w-full bg-studio-900 border border-studio-750 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
                  >
                    <option value="social_bold">Social Bold (Yellow Stroke · Viral TikTok/Shorts)</option>
                    <option value="neon_highlight">Neon Electric Cyan (Glowing Border)</option>
                    <option value="boxed_minimal">Boxed Minimal (Clean Translucent Card)</option>
                    <option value="classic_cinema">Classic Cinema (Serif Golden Subtitles)</option>
                  </select>
                </div>

                {/* Background Music Track */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-medium text-studio-300 flex items-center gap-1">
                      <Music className="w-3.5 h-3.5 text-accent-amber" />
                      Background Music (Auto-Ducked)
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1 text-[10px] text-accent-cyan hover:underline cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="audio/*,.wav,.mp3,.m4a,.ogg"
                          className="hidden"
                          onChange={handleUploadBgm}
                        />
                      </label>
                      <label className="flex items-center gap-1.5 text-[11px] text-studio-400 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={currentProject.has_bgm}
                          onChange={(e) => handleUpdateProject({ has_bgm: e.target.checked })}
                          className="rounded border-studio-700 text-accent-purple focus:ring-0"
                        />
                        <span>Enable</span>
                      </label>
                    </div>
                  </div>
                  {currentProject.has_bgm && (
                    <select
                      value={currentProject.bgm_track || "ambient_cinematic.wav"}
                      onChange={(e) => handleUpdateProject({ bgm_track: e.target.value })}
                      className="w-full bg-studio-900 border border-studio-750 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
                    >
                      {audioTracks.length > 0 ? (
                        audioTracks.map((trk) => (
                          <option key={trk.filename} value={trk.filename}>
                            {trk.title}
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="ambient_cinematic.wav">Ambient Cinematic Flow</option>
                          <option value="upbeat_corporate.wav">Upbeat Modern Pulse</option>
                        </>
                      )}
                    </select>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Timeline */}
        <TimelineEditor
          scenes={scenes}
          selectedSceneIndex={selectedSceneIdx}
          onSelectScene={(idx) => setSelectedSceneIdx(idx)}
          onAddScene={handleAddScene}
        />
      </main>

      {/* Media Library Picker Modal */}
      {isMediaModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="studio-glass rounded-3xl max-w-2xl w-full max-h-[80vh] flex flex-col border border-studio-700/80 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-studio-800">
              <div className="flex items-center gap-2">
                <Film className="w-5 h-5 text-accent-purple" />
                <h3 className="text-sm font-bold text-white">Media Library Assets</h3>
              </div>
              <button
                onClick={() => setIsMediaModalOpen(false)}
                className="p-1 rounded-lg text-studio-400 hover:text-white hover:bg-studio-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 flex-1 overflow-y-auto">
              {loadingMedia ? (
                <div className="py-12 flex items-center justify-center gap-2 text-studio-400 text-xs">
                  <Loader2 className="w-4 h-4 animate-spin text-accent-purple" />
                  <span>Loading asset library...</span>
                </div>
              ) : mediaLibrary.length === 0 ? (
                <div className="py-12 text-center text-xs text-studio-400">
                  <p>No media files uploaded yet.</p>
                  <p className="mt-1 text-studio-500">Upload images or videos directly on any scene card.</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {mediaLibrary.map((item) => (
                    <div
                      key={item.name}
                      onClick={() => handleSelectMediaItem(item)}
                      className="group relative rounded-xl overflow-hidden border border-studio-750 hover:border-accent-purple cursor-pointer bg-studio-900 aspect-square flex flex-col items-center justify-center transition-all hover:scale-[1.02]"
                    >
                      {item.is_video ? (
                        <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center">
                          <Film className="w-6 h-6 text-accent-cyan mb-1" />
                          <span className="text-[10px] text-studio-300 font-mono truncate w-full">
                            {item.name}
                          </span>
                        </div>
                      ) : (
                        <img
                          src={getMediaFileUrl(item.name)}
                          alt={item.filename || item.name}
                          className="w-full h-full object-cover"
                        />
                      )}
                      {item.id && (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteMediaAsset(item, e)}
                          className="absolute top-1.5 right-1.5 z-10 p-1 rounded-lg bg-black/70 text-studio-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Delete Asset"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <span className="px-2 py-1 rounded bg-accent-purple text-[10px] font-bold text-white">
                          Select
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-studio-800 flex justify-end">
              <button
                onClick={() => setIsMediaModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-studio-800 hover:bg-studio-700 text-studio-300 hover:text-white transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function EditorPage() {
  return (
    <Suspense
      fallback={
        <div className="ml-64 p-8 flex items-center justify-center min-h-[50vh]">
          <div className="flex items-center gap-3 text-studio-400 text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-accent-purple" />
            <span>Loading Studio Editor...</span>
          </div>
        </div>
      }
    >
      <EditorContent />
    </Suspense>
  );
}
