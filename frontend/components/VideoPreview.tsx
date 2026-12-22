"use client";

import { useState, useRef, useEffect } from "react";
import { Scene } from "@/lib/types";
import { getProjectOutputUrl, getProjectSubtitlesUrl, getMediaFileUrl, downloadClientSrt } from "@/lib/api";
import {
  Play,
  Pause,
  RotateCcw,
  Download,
  Volume2,
  VolumeX,
  FileText,
  Sparkles,
  Film
} from "lucide-react";

interface VideoPreviewProps {
  projectId: string;
  isRendered: boolean;
  scenes: Scene[];
  aspectRatio?: string;
  activeSceneIndex?: number;
  subtitleStyle?: string;
  onSceneChange?: (index: number) => void;
}

export default function VideoPreview({
  projectId,
  isRendered,
  scenes,
  aspectRatio = "9:16",
  activeSceneIndex = 0,
  subtitleStyle = "social_bold",
  onSceneChange,
}: VideoPreviewProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(activeSceneIndex);
  const [sceneProgress, setSceneProgress] = useState(0);
  const [muted, setMuted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setCurrentIdx(activeSceneIndex);
    setSceneProgress(0);
  }, [activeSceneIndex]);

  const isVertical = aspectRatio === "9:16";
  const activeScene = scenes[currentIdx] || scenes[0];

  // Live unrendered slideshow playback simulation
  useEffect(() => {
    if (isRendered) return;

    if (!isPlaying) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    const intervalMs = 100;
    const durSec = activeScene?.duration_seconds || 5;
    const stepIncrement = (intervalMs / (durSec * 1000)) * 100;

    timerRef.current = setInterval(() => {
      setSceneProgress((prev) => {
        if (prev + stepIncrement >= 100) {
          // Advance to next scene
          const nextIdx = (currentIdx + 1) % (scenes.length || 1);
          setCurrentIdx(nextIdx);
          if (onSceneChange) onSceneChange(nextIdx);
          return 0;
        }
        return prev + stepIncrement;
      });
    }, intervalMs);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, isRendered, currentIdx, activeScene, scenes.length, onSceneChange]);

  const handleTogglePlay = () => {
    if (isRendered && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    } else {
      setIsPlaying(!isPlaying);
    }
  };

  const handleReset = () => {
    if (isRendered && videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play();
      setIsPlaying(true);
    } else {
      setCurrentIdx(0);
      setSceneProgress(0);
      if (onSceneChange) onSceneChange(0);
    }
  };

  // Resolve media URL for user uploaded assets
  const mediaUrl = getMediaFileUrl(activeScene?.media_path || "");
  const isVideoFile = activeScene?.media_path?.toLowerCase().match(/\.(mp4|mov|webm|avi|mkv)$/);
  const objectFitClass =
    activeScene?.crop_mode === "contain"
      ? "object-contain"
      : activeScene?.crop_mode === "stretch"
      ? "object-fill"
      : "object-cover";

  // CSS Filter for color preset preview
  const getColorPresetFilter = (preset?: string) => {
    switch (preset) {
      case "natural_realism":
        return "contrast(1.03) saturate(1.02) brightness(1.01)";
      case "soft_daylight":
        return "contrast(1.04) saturate(1.03) brightness(1.02)";
      case "cinematic_teal_orange":
        return "contrast(1.15) saturate(1.25) hue-rotate(-10deg)";
      case "moody_monochrome":
        return "grayscale(1) contrast(1.2)";
      case "warm_vintage":
        return "sepia(0.4) contrast(1.05) brightness(0.95)";
      case "cyberpunk_neon":
        return "saturate(1.9) contrast(1.25) hue-rotate(15deg)";
      case "dramatic_bleach":
        return "contrast(1.4) saturate(0.55)";
      default:
        return "none";
    }
  };

  const colorFilterStyle = getColorPresetFilter(activeScene?.color_preset);

  // Subtitle styling render
  const renderSubtitle = () => {
    const text = activeScene?.subtitle || activeScene?.dialogue;
    if (!text) return null;

    if (subtitleStyle === "social_bold") {
      return (
        <div className="z-10 mb-8 px-4 text-center">
          <p
            className="text-sm font-black uppercase tracking-wider text-[#FFE600] drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
            style={{ textShadow: "2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000" }}
          >
            {text}
          </p>
        </div>
      );
    }

    if (subtitleStyle === "neon_highlight") {
      return (
        <div className="z-10 mb-8 px-4 text-center">
          <div className="inline-block bg-black/80 border border-[#00F0FF] rounded-xl px-3 py-1.5 shadow-[0_0_15px_rgba(0,240,255,0.4)]">
            <p className="text-xs font-bold text-[#00F0FF] drop-shadow-[0_0_8px_#00F0FF]">
              {text}
            </p>
          </div>
        </div>
      );
    }

    if (subtitleStyle === "boxed_minimal") {
      return (
        <div className="z-10 mb-8 px-4 text-center">
          <div className="inline-block bg-neutral-900/90 border border-neutral-700/80 rounded-xl px-3.5 py-1.5 shadow-lg backdrop-blur-md">
            <p className="text-xs font-semibold text-white">
              {text}
            </p>
          </div>
        </div>
      );
    }

    // classic_cinema
    return (
      <div className="z-10 mb-8 px-4 text-center">
        <p className="text-xs italic tracking-widest font-serif text-[#F8E7B9] drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
          {text}
        </p>
      </div>
    );
  };

  return (
    <div className="flex flex-col items-center justify-center h-full">
      {/* Video Container Frame */}
      <div
        className={`relative rounded-3xl overflow-hidden border-2 border-studio-700/80 shadow-2xl bg-studio-950 flex flex-col justify-center items-center transition-all ${
          isVertical ? "w-[315px] h-[560px]" : "w-[600px] h-[338px]"
        }`}
      >
        {isRendered ? (
          // Final Rendered MP4 Player
          <video
            ref={videoRef}
            src={getProjectOutputUrl(projectId)}
            controls={false}
            loop
            muted={muted}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            className="w-full h-full object-cover"
          />
        ) : (
          // Live Scene Editor Preview
          <div className="w-full h-full relative flex flex-col justify-between p-4 select-none overflow-hidden bg-studio-950">
            {/* Background Layer: Real Image/Video or Dynamic Synthetic Gradient */}
            <div className="absolute inset-0 z-0 overflow-hidden flex items-center justify-center">
              {activeScene?.media_path && mediaUrl ? (
                isVideoFile ? (
                  <video
                    src={mediaUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className={`w-full h-full ${objectFitClass} transition-transform duration-700`}
                    style={{ filter: colorFilterStyle }}
                  />
                ) : (
                  <img
                    src={mediaUrl}
                    alt={activeScene.visual_prompt || "Scene Media"}
                    className={`w-full h-full ${objectFitClass} transition-transform duration-700`}
                    style={{ filter: colorFilterStyle }}
                  />
                )
              ) : (
                <div
                  className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-studio-900 via-studio-850 to-studio-950 text-center"
                  style={{ filter: colorFilterStyle }}
                >
                  <div className="w-14 h-14 rounded-2xl bg-studio-800/90 border border-studio-700 flex items-center justify-center mb-3 shadow-inner">
                    <Sparkles className="w-7 h-7 text-accent-indigo animate-pulse" />
                  </div>
                  <p className="text-xs font-semibold text-studio-200 line-clamp-3 max-w-[220px]">
                    {activeScene?.visual_prompt || "Dynamic Ken Burns Slide"}
                  </p>
                  <span className="inline-block mt-2 text-[10px] text-accent-purple uppercase tracking-wider font-semibold">
                    Motion: {activeScene?.camera_movement || "slow_zoom"}
                  </span>
                </div>
              )}
              {/* Subtle vignette/gradient overlay for subtitle readability */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 pointer-events-none" />
            </div>

            {/* Scene Header Badge */}
            <div className="flex items-center justify-between z-10">
              <span className="text-[10px] font-bold tracking-widest uppercase px-2.5 py-1 rounded-full bg-studio-900/90 border border-studio-700/80 text-accent-purple shadow-sm">
                Scene {(activeScene?.scene_number || 1).toString().padStart(2, "0")} / {scenes.length}
              </span>
              <span className="text-[10px] font-medium text-studio-300 bg-studio-900/90 px-2 py-0.5 rounded-md border border-studio-800">
                {activeScene?.duration_seconds || 5}s
              </span>
            </div>

            {/* Subtitles Overlay */}
            {renderSubtitle()}

            {/* Scene Progress Indicator (Slideshow mode) */}
            {isPlaying && (
              <div className="absolute bottom-14 inset-x-4 h-1 bg-white/20 rounded-full overflow-hidden z-20">
                <div
                  className="h-full bg-accent-purple transition-all duration-100 ease-linear"
                  style={{ width: `${sceneProgress}%` }}
                />
              </div>
            )}
          </div>
        )}

        {/* Video Controls Bar Overlay */}
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-studio-950 via-studio-950/80 to-transparent p-3 flex items-center justify-between z-20">
          <div className="flex items-center gap-2">
            <button
              onClick={handleTogglePlay}
              className="w-8 h-8 rounded-full bg-accent-purple hover:bg-accent-purple/90 text-white flex items-center justify-center transition-transform hover:scale-105 shadow-md"
              title={isPlaying ? "Pause Preview" : "Play Preview"}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <button
              onClick={handleReset}
              className="p-1.5 rounded-lg text-studio-400 hover:text-white transition-colors"
              title="Restart from Scene 1"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setMuted(!muted)}
              className="p-1.5 rounded-lg text-studio-400 hover:text-white transition-colors"
              title={muted ? "Unmute" : "Mute"}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {isRendered ? (
              <>
                <a
                  href={getProjectSubtitlesUrl(projectId)}
                  target="_blank"
                  rel="noreferrer"
                  download
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-studio-800 hover:bg-studio-700 text-studio-300 hover:text-white text-xs font-semibold transition-all border border-studio-700"
                  title="Export SRT Subtitles"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>SRT</span>
                </a>
                <a
                  href={getProjectOutputUrl(projectId, true)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 text-xs font-semibold transition-all border border-emerald-500/30"
                  title="Download MP4 Video"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export</span>
                </a>
              </>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => downloadClientSrt(`project_${projectId}`, scenes)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-studio-800 hover:bg-studio-700 text-studio-200 hover:text-white text-[11px] font-medium transition-all border border-studio-700"
                  title="Download SRT Subtitles"
                >
                  <FileText className="w-3 h-3" />
                  <span>SRT</span>
                </button>
                <span className="text-[10px] text-studio-400 bg-studio-900/90 px-2 py-1 rounded-md border border-studio-800">
                  Live Preview
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
