"use client";

import Link from "next/link";
import { Project } from "@/lib/types";
import { getProjectOutputUrl } from "@/lib/api";
import {
  Clapperboard,
  Clock,
  Layers,
  Download,
  Trash2,
  Smartphone,
  Monitor,
} from "lucide-react";

interface ProjectCardProps {
  project: Project;
  onDelete: (id: string) => void;
}

export default function ProjectCard({ project, onDelete }: ProjectCardProps) {
  const isVertical = project.aspect_ratio === "9:16";
  const isRendered = project.status === "rendered";

  return (
    <div className="studio-glass rounded-2xl p-5 studio-glass-hover flex flex-col justify-between h-full group relative">
      {/* Top Header */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] px-2 py-0.5 rounded-md bg-white/[0.05] text-studio-200 border border-white/[0.07]">
            {project.style || "Cinematic"}
          </span>
          <span className="flex items-center gap-1 text-[11px] text-studio-400 tabular-nums">
            {isVertical ? (
              <>
                <Smartphone className="w-3 h-3 text-studio-500" />
                9:16
              </>
            ) : (
              <>
                <Monitor className="w-3 h-3 text-studio-500" />
                16:9
              </>
            )}
          </span>
        </div>

        <h3 className="font-semibold text-white text-[14px] tracking-[-0.01em] leading-snug line-clamp-2 mb-1.5 group-hover:text-purple-200 transition-colors">
          {project.title}
        </h3>

        <p className="text-xs text-studio-400 line-clamp-2 leading-relaxed min-h-[2.5rem] mb-4">
          {project.topic || "Untitled video project"}
        </p>
      </div>

      {/* Meta Specs & Actions */}
      <div>
        <div className="flex items-center justify-between text-[11px] text-studio-400 pt-3 border-t border-white/[0.06] mb-3.5 tabular-nums">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3 text-studio-500" />
              {project.duration}s
            </span>
            <span className="flex items-center gap-1">
              <Layers className="w-3 h-3 text-studio-500" />
              {project.scene_count ?? "–"} Scenes
            </span>
          </div>
          <span
            className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border ${
              isRendered
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                : "bg-white/[0.03] text-studio-400 border-white/[0.06]"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isRendered ? "bg-emerald-400" : "bg-studio-500"
              }`}
            />
            {isRendered ? "Rendered" : "Draft"}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <Link
            href={`/editor?id=${project.id}`}
            className="flex-1 flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-white font-medium text-xs transition-colors border border-white/[0.07]"
          >
            <Clapperboard className="w-3.5 h-3.5 text-accent-purple" />
            <span>Open Studio</span>
          </Link>

          {isRendered && (
            <a
              href={getProjectOutputUrl(project.id, true)}
              target="_blank"
              rel="noreferrer"
              className="h-9 w-9 flex items-center justify-center rounded-lg bg-white/[0.04] hover:bg-emerald-500/15 text-emerald-400 transition-colors border border-white/[0.07]"
              title="Download MP4"
            >
              <Download className="w-3.5 h-3.5" />
            </a>
          )}

          <button
            onClick={() => onDelete(project.id)}
            className="h-9 w-9 flex items-center justify-center rounded-lg bg-white/[0.04] hover:bg-red-500/15 text-studio-400 hover:text-red-400 transition-colors border border-white/[0.07]"
            title="Delete Project"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
