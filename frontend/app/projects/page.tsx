"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import ProjectCard from "@/components/ProjectCard";
import { Project } from "@/lib/types";
import { fetchProjects, createProject, deleteProject } from "@/lib/api";
import { FolderKanban, Plus, Search, Filter, Sparkles } from "lucide-react";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStyle, setFilterStyle] = useState("all");
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");

  const loadProjects = async () => {
    try {
      const data = await fetchProjects();
      setProjects(data);
    } catch (err) {
      console.error("Failed to load projects:", err);
    }
  };

  useEffect(() => {
    loadProjects();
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

  const handleCreateBlank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      const proj = await createProject({
        title: newTitle.trim(),
        duration: 30,
        aspect_ratio: "9:16",
        resolution: "720x1280",
        style: "Cinematic",
      });
      setProjects([proj, ...projects]);
      setIsCreating(false);
      setNewTitle("");
    } catch (err) {
      alert("Creation failed: " + err);
    }
  };

  const filteredProjects = projects.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.topic && p.topic.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStyle = filterStyle === "all" || p.style === filterStyle;
    return matchesSearch && matchesStyle;
  });

  return (
    <>
      <Navbar
        title="Project Management"
        subtitle={`Browse and organize ${projects.length} short video projects`}
        actionButton={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsCreating(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-studio-800 hover:bg-studio-700 text-white transition-colors border border-studio-700/60"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Blank Project</span>
            </button>
            <Link
              href="/generate"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-accent-purple to-accent-indigo hover:from-accent-purple/90 text-white shadow-md shadow-accent-purple/20 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Wizard</span>
            </Link>
          </div>
        }
      />

      <main className="ml-64 flex-1">
        <div className="max-w-6xl mx-auto px-8 py-8 space-y-6">
        {/* Search & Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-studio-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects by title or topic..."
              className="w-full bg-studio-900 border border-studio-700/80 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-studio-500 focus:outline-none focus:border-accent-purple transition-all"
            />
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Filter className="w-3.5 h-3.5 text-studio-400" />
            <span className="text-studio-400">Filter:</span>
            <select
              value={filterStyle}
              onChange={(e) => setFilterStyle(e.target.value)}
              className="bg-studio-900 border border-studio-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
            >
              <option value="all">All Styles</option>
              <option value="Cinematic">Cinematic</option>
              <option value="Educational">Educational</option>
              <option value="Motivational">Motivational</option>
              <option value="Documentary">Documentary</option>
            </select>
          </div>
        </div>

        {/* Create Blank Project Modal */}
        {isCreating && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <form
              onSubmit={handleCreateBlank}
              className="studio-glass rounded-2xl p-6 border border-studio-700 max-w-md w-full space-y-4 shadow-2xl"
            >
              <h3 className="text-sm font-bold text-white">Create New Blank Project</h3>
              <div>
                <label className="text-xs text-studio-400 block mb-1">
                  Project Title
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Daily Motivation #14"
                  className="w-full bg-studio-900 border border-studio-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-accent-purple"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-3 py-1.5 rounded-xl text-xs text-studio-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-accent-purple text-white shadow-md shadow-accent-purple/20"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Projects Grid */}
        {filteredProjects.length === 0 ? (
          <div className="studio-glass rounded-2xl p-12 text-center border border-studio-700/60">
            <FolderKanban className="w-10 h-10 text-studio-500 mx-auto mb-3" />
            <h4 className="text-sm font-semibold text-white mb-1">
              No matching projects found
            </h4>
            <p className="text-xs text-studio-400 max-w-sm mx-auto mb-4">
              Try adjusting your search query or create a new video short.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {filteredProjects.map((p) => (
              <ProjectCard key={p.id} project={p} onDelete={handleDelete} />
            ))}
          </div>
        )}
        </div>
      </main>
    </>
  );
}
