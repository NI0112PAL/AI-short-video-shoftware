"use client";

import { Job } from "@/lib/types";
import { getProjectOutputUrl } from "@/lib/api";
import { CheckCircle2, AlertTriangle, Loader2, Download, Film, Sparkles } from "lucide-react";

interface RenderProgressProps {
  job: Job | null;
  projectId: string;
  onDismiss?: () => void;
}

export default function RenderProgress({ job, projectId, onDismiss }: RenderProgressProps) {
  if (!job) return null;

  const isCompleted = job.status === "completed";
  const isFailed = job.status === "failed";
  const isRunning = job.status === "running" || job.status === "queued";

  return (
    <div className="studio-glass rounded-2xl p-5 border border-studio-700/80 shadow-2xl space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isRunning && <Loader2 className="w-4 h-4 text-accent-purple animate-spin" />}
          {isCompleted && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
          {isFailed && <AlertTriangle className="w-4 h-4 text-red-400" />}
          <h4 className="text-sm font-semibold text-white">
            {isCompleted ? "Render Finished!" : isFailed ? "Render Encountered Error" : "Rendering Video Composition..."}
          </h4>
        </div>
        <span className="text-xs font-bold text-accent-purple">
          {job.progress}%
        </span>
      </div>

      {/* Progress Bar Track */}
      <div className="w-full h-2 rounded-full bg-studio-950 overflow-hidden border border-studio-800">
        <div
          className={`h-full transition-all duration-300 rounded-full ${
            isFailed
              ? "bg-red-500"
              : isCompleted
              ? "bg-emerald-400"
              : "bg-gradient-to-r from-accent-purple to-accent-indigo"
          }`}
          style={{ width: `${Math.max(5, job.progress)}%` }}
        />
      </div>

      {/* Status Message */}
      <p className="text-xs text-studio-300 leading-relaxed">
        {job.message || "Processing video stages..."}
      </p>

      {/* Error Details */}
      {isFailed && job.error_details && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-300 font-mono overflow-x-auto max-h-32">
          {job.error_details}
        </div>
      )}

      {/* Completion Action */}
      {isCompleted && (
        <div className="pt-2 flex items-center justify-between gap-3 border-t border-studio-700/50">
          <span className="text-xs text-studio-400">
            Export ready in 720x1280 H.264
          </span>
          <a
            href={getProjectOutputUrl(projectId, true)}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white text-xs font-semibold shadow-lg shadow-emerald-500/20 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download MP4</span>
          </a>
        </div>
      )}
    </div>
  );
}
