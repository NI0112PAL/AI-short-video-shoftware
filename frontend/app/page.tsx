"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import ProjectCard from "@/components/ProjectCard";
import { Project, Job, EngineDiagnostics, SystemHealth } from "@/lib/types";
import { fetchProjects, fetchRecentJobs, fetchEngines, fetchHealth, deleteProject } from "@/lib/api";
import {
  Sparkles,
  Clapperboard,
  Film,
  UserCheck,
  Cpu,
  Layers,
  ArrowRight,
  HardDrive,
  CheckCircle,
  Clock,
  Activity,
  AlertCircle,
} from "lucide-react";

export default function Dashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [engines, setEngines] = useState<EngineDiagnostics | null>(null);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [projs, jbs, engs, hlth] = await Promise.allSettled([
        fetchProjects(),
        fetchRecentJobs(),
        fetchEngines(),
        fetchHealth(),
      ]);

      if (projs.status === "fulfilled") setProjects(projs.value);
      if (jbs.status === "fulfilled") setJobs(jbs.value);
      if (engs.status === "fulfilled") setEngines(engs.value);
      if (hlth.status === "fulfilled") setHealth(hlth.value);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this project?")) return;
    try {
      await deleteProject(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      alert("Delete failed: " + err);
    }
  };

  return (
    <>
      <Navbar
        title="Creator Dashboard"
        subtitle="Manage your shorts, monitor rendering jobs, and start new video projects"
      />

      <main className="ml-64 flex-1">
        <div className="max-w-6xl mx-auto px-8 py-8 space-y-8">
        {/* Quick Action Hero Banners */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {/* Text-to-Video Quick Action */}
          <Link
            href="/generate"
            className="studio-glass rounded-2xl p-6 studio-glass-hover group relative flex flex-col justify-between h-full"
          >
            <div className="w-9 h-9 rounded-lg bg-accent-purple/15 text-accent-purple flex items-center justify-center mb-4 border border-accent-purple/25">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-white group-hover:text-purple-200 transition-colors mb-1.5">
                Text to AI Short
              </h3>
              <p className="text-xs text-studio-400 leading-relaxed mb-5">
                Generate scripts, structured scenes, narration, and safe-area subtitles — single or bulk.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-studio-200 group-hover:text-white">
              <span>Open Generator</span>
              <ArrowRight className="w-3.5 h-3.5 text-accent-purple group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Timeline Studio Editor */}
          <Link
            href="/editor"
            className="studio-glass rounded-2xl p-6 studio-glass-hover group relative flex flex-col justify-between h-full"
          >
            <div className="w-9 h-9 rounded-lg bg-accent-indigo/15 text-accent-indigo flex items-center justify-center mb-4 border border-accent-indigo/25">
              <Clapperboard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-white group-hover:text-indigo-200 transition-colors mb-1.5">
                Timeline Video Editor
              </h3>
              <p className="text-xs text-studio-400 leading-relaxed mb-5">
                Edit scenes with 100% face & body lock, custom voiceovers, realism grading, and live preview.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-studio-200 group-hover:text-white">
              <span>Open Studio</span>
              <ArrowRight className="w-3.5 h-3.5 text-accent-indigo group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Custom Voice Studio */}
          <Link
            href="/voices"
            className="studio-glass rounded-2xl p-6 studio-glass-hover group relative flex flex-col justify-between h-full"
          >
            <div className="w-9 h-9 rounded-lg bg-accent-cyan/15 text-accent-cyan flex items-center justify-center mb-4 border border-accent-cyan/25">
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-white group-hover:text-cyan-200 transition-colors mb-1.5">
                Custom Voice Studio
              </h3>
              <p className="text-xs text-studio-400 leading-relaxed mb-5">
                Save custom pitch/speed voice presets, record from mic, or attach voiceovers per scene.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-studio-200 group-hover:text-white">
              <span>Manage Voices</span>
              <ArrowRight className="w-3.5 h-3.5 text-accent-cyan group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        </div>

        {/* System & Hardware Availability Panel */}
        <div className="studio-glass rounded-2xl p-6 border border-studio-700/60 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-accent-indigo" />
              Engine Availability & System Diagnostics
            </h3>
            <Link
              href="/settings"
              className="text-xs text-accent-purple hover:underline"
            >
              Full Diagnostics →
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {/* CPU Engine */}
            <div className="bg-studio-900/80 rounded-xl p-3.5 border border-studio-700/50">
              <span className="text-[11px] text-studio-400 font-medium block mb-1">
                CPU Render Engine
              </span>
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5" />
                FFmpeg 720p Active
              </span>
            </div>

            {/* Voice Engine */}
            <div className="bg-studio-900/80 rounded-xl p-3.5 border border-studio-700/50">
              <span className="text-[11px] text-studio-400 font-medium block mb-1">
                Windows Speech
              </span>
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                {engines?.engines?.voice_engine?.installed_voices_count || 2} Voices Ready
              </span>
            </div>

            {/* Local LLM Ollama */}
            <div className="bg-studio-900/80 rounded-xl p-3.5 border border-studio-700/50">
              <span className="text-[11px] text-studio-400 font-medium block mb-1">
                Ollama Script LLM
              </span>
              <span className="text-xs font-bold text-studio-300 truncate block">
                {engines?.hardware?.ollama_status?.includes("Available") ? "Connected" : "Offline (Template Fallback)"}
              </span>
            </div>

            {/* GPU Worker */}
            <div className="bg-studio-900/80 rounded-xl p-3.5 border border-studio-700/50">
              <span className="text-[11px] text-studio-400 font-medium block mb-1">
                ComfyUI / Neural Lip-Sync
              </span>
              <span className="text-xs font-bold text-amber-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                Requires External GPU
              </span>
            </div>
          </div>
        </div>

        {/* Recent Projects Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Film className="w-4 h-4 text-accent-purple" />
              Recent Video Projects ({projects.length})
            </h3>
            <Link
              href="/projects"
              className="text-xs text-studio-400 hover:text-white transition-colors"
            >
              View All Projects →
            </Link>
          </div>

          {projects.length === 0 ? (
            <div className="studio-glass rounded-2xl p-12 text-center border border-studio-700/60">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-studio-850 flex items-center justify-center mb-3 text-studio-400">
                <Film className="w-6 h-6 text-accent-purple" />
              </div>
              <h4 className="text-sm font-semibold text-white mb-1">
                No Video Projects Yet
              </h4>
              <p className="text-xs text-studio-400 max-w-sm mx-auto mb-4">
                Start your first project using our AI script wizard or timeline editor.
              </p>
              <Link
                href="/generate"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-accent-purple text-white shadow-md shadow-accent-purple/20 hover:bg-accent-purple/90"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Create Your First Short</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {projects.slice(0, 6).map((proj) => (
                <ProjectCard
                  key={proj.id}
                  project={proj}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </div>

        {/* Active & Recent Render Jobs Queue */}
        {jobs.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-accent-indigo" />
              Recent Render Queue ({jobs.length})
            </h3>
            <div className="studio-glass rounded-2xl p-4 border border-studio-700/60 divide-y divide-studio-800">
              {jobs.slice(0, 4).map((job) => (
                <div key={job.id} className="py-2.5 flex items-center justify-between text-xs first:pt-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        job.status === "completed"
                          ? "bg-emerald-400"
                          : job.status === "failed"
                          ? "bg-red-400"
                          : "bg-accent-purple animate-pulse"
                      }`}
                    />
                    <span className="font-semibold text-white">
                      Job #{job.id.slice(0, 8)}
                    </span>
                    <span className="text-studio-400 truncate max-w-xs">
                      {job.message}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-studio-300">
                    {job.progress}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        </div>
      </main>
    </>
  );
}
