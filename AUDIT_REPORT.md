# AI Shorts Studio — Engineering Audit Report (V1 Baseline)

**Auditor:** Principal AI/ML Engineer, Full-Stack Architect & Quality Assurance Lead  
**Audit Date:** October 27, 2026  
**Environment:** Windows 10/11 x64, 8 GB RAM, Integrated Intel/AMD Graphics, FFmpeg 9.0.2, Python 3.14.2, Node v20.20.2

---

## 1. Executive Summary

This audit evaluates the codebase of **AI Shorts Studio** against the engineering specifications and reported capabilities. Each subsystem has been inspected through code analysis, test execution, and pipeline tracing.

### Classification Categories:
- **VERIFIED WORKING**: Code exists, tests pass, real functional output produced.
- **IMPLEMENTED BUT UNTESTED**: Code exists and is syntactically valid, but lacks automated test coverage.
- **PARTIALLY IMPLEMENTED**: Basic interface exists, but critical functional logic is incomplete or fallback-only.
- **ADAPTER ONLY**: Architectural interface or contract provided; execution delegated to external worker.
- **MISSING**: Advertised or required feature is not present in code.
- **BLOCKED BY HARDWARE**: Feature genuinely requires dedicated GPU (e.g. 12+ GB VRAM for neural diffusion or neural lip-sync).

---

## 2. Detailed Subsystem Audit & Evidence

### A. Project & Scene CRUD Persistence
- **Status:** **VERIFIED WORKING**
- **Evidence:** `backend/database/schema.py`, `backend/services/project_service.py`, `backend/tests/test_projects.py`.
- **Findings:** SQLite database (`data/studio.db`) initializes tables (`projects`, `scenes`, `jobs`, `media`). CRUD operations for projects and scenes persist data with foreign key cascading and updated timestamps.
- **Defect Identified:** Scene reordering API exists via updates, but frontend has no "Move Up", "Move Down", or drag reorder controls.

### B. Script Engine (Offline Templates & Ollama)
- **Status:** **VERIFIED WORKING**
- **Evidence:** `backend/engines/script_engine.py`, `backend/tests/test_storyboard.py`.
- **Findings:**
  - Mode A (Offline deterministic template): Generates structured hooks, body scenes, and calls-to-action in English and Hindi. Verified in `test_script_generation_offline`.
  - Mode B (Ollama local AI): HTTP call to `http://localhost:11434/api/generate` with timeout (12s) and safe fallback to Mode A.
- **Defect Identified:** Prompt topics with specialized niches (e.g. beauty salon, product ads, local business) rely on generic templates unless expanded.

### C. Voice & Narration Engine
- **Status:** **PARTIALLY IMPLEMENTED**
- **Evidence:** `backend/engines/voice_engine.py`, `backend/api/voices.py`.
- **Findings:**
  - Windows SAPI5 voice detection and PowerShell synthesis to `.wav` works reliably. Verified with `Microsoft David Desktop` and `Microsoft Zira Desktop`.
  - Detection correctly recognizes that no native Devanagari Hindi SAPI5 voice is installed.
- **Defects & Gaps:**
  - **No modular TTS-provider architecture:** The engine is hardcoded to PowerShell SAPI5. It lacks a polymorphic provider base class (`TTSProvider`) supporting Windows SAPI5, Piper TTS, and Cloud/GPU adapters.
  - **No speech speed (rate) control in editor:** `rate` is supported in `synthesize_to_wav`, but the frontend editor does not expose narration rate or volume sliders.

### D. Video Engine & CPU Video Creation
- **Status:** **PARTIALLY IMPLEMENTED**
- **Evidence:** `backend/engines/video_engine.py`, `backend/engines/render_engine.py`.
- **Findings:**
  - Pillow gradient background generation works cleanly (`VideoEngine.generate_synthetic_slide`).
  - Single-image Ken Burns camera movement (`slow_zoom`, `zoom_out`, `pan_left`, `pan_right`, `static`) operates at ~7x real-time on CPU.
- **Critical Defects & Gaps:**
  - **User Video Clips Unsupported:** If a user uploads an `.mp4` or `.mov` clip, `VideoEngine.create_scene_clip` feeds it into `zoompan` as if it were an image, which fails or produces broken streams.
  - **No Real Video Transitions:** `render_engine.py` uses `-f concat -c copy` between scene clips, resulting in hard cuts despite `transition="fade"` or `"wipe"` settings.
  - **No Color Grading / Cinematic LUTs:** No color filter controls (e.g., Cinematic Teal & Orange, Moody Monochrome, Warm Vintage, High Contrast).
  - **No Media Crop / Aspect Ratio Fitting:** User-supplied images or videos with non-matching aspect ratios are stretched or lack smart crop/pad handling.

### E. Audio Engine & Background Music Mixing
- **Status:** **MISSING / PARTIALLY IMPLEMENTED**
- **Evidence:** `backend/engines/render_engine.py` line 44.
- **Findings:**
  - `has_bgm` flag exists in database and models, but **no background music file is ever loaded, mixed, or attenuated in FFmpeg!**
  - No music import/upload endpoint for background tracks.
  - No automated audio ducking (sidechain compression / narration-priority volume attenuation).
  - No audio normalization (`loudnorm` / `dynaudnorm`) to balance spoken loudness against background music.

### F. Subtitle Engine
- **Status:** **PARTIALLY IMPLEMENTED**
- **Evidence:** `backend/engines/subtitle_engine.py`, `backend/tests/test_storyboard.py`.
- **Findings:**
  - Generates standard SRT and ASS subtitle files with safe vertical margins (120px above bottom edge).
- **Defects & Gaps:**
  - **Single static style:** Only one default font/style is supported. Missing social media presets (e.g. Bold Yellow Outline, Neon Karaoke, Boxed Minimal, Classic Cinema).
  - **Phrase / Word Timing:** Narration subtitles display for the entire duration of the scene without phrase-level pacing.
  - **No Subtitle Export Endpoint:** Users cannot download the generated `.srt` or `.ass` file independently of the video.

### G. Frontend Video Editor V2
- **Status:** **PARTIALLY IMPLEMENTED**
- **Evidence:** `frontend/app/editor/page.tsx`, `components/VideoPreview.tsx`.
- **Findings:**
  - Project loading, scene card editing, and timeline multi-track representation function properly.
- **Defects & Gaps:**
  - **Live Preview is Text Mockup Only:** The video preview player in editor mode shows a mock card and does not preview actual user-uploaded images/videos or subtitle presets.
  - **No Media Library:** No centralized browser for uploaded media assets.
  - **No Scene Reorder UI:** Cannot reorder scenes up or down.
  - **No Subtitle Preset Selector:** Editor has no controls for subtitle styling.

### H. Advanced AI Providers & Lip-Sync
- **Status:** **ADAPTER ONLY (BLOCKED BY LOCAL HARDWARE)**
- **Evidence:** `backend/engines/lipsync_engine.py`, `backend/integrations/comfyui_client.py`.
- **Findings:**
  - The system honestly reports that neural lip-sync (MuseTalk) and heavy diffusion (Wan / ComfyUI) require dedicated GPUs and external workers.
  - Missing a unified provider contract (`AIProvider`) defining `text_to_image`, `text_to_video`, `image_to_video`, `speech_to_video`, `avatar_lipsync`.

---

## 3. Audit Classification Matrix

| Feature | Audit Classification | Action Required in V2 |
| :--- | :--- | :--- |
| **Project & Scene Persistence** | **VERIFIED WORKING** | Add scene reordering controls (Move Up/Down). |
| **Offline Script Generation** | **VERIFIED WORKING** | Add rich domain templates (Salon, Products, Tech). |
| **Ollama Script AI** | **VERIFIED WORKING** | Retain with robust prompt structuring. |
| **User Media: Image Selection** | **VERIFIED WORKING** | Maintain and support aspect ratio smart cropping. |
| **User Media: Video Selection** | **MISSING** | Add video upload, probe, duration sync, and transcode. |
| **Ken Burns Camera Motion** | **VERIFIED WORKING** | Enhance with crop/pan presets. |
| **Cinematic Color Grading** | **MISSING** | Implement FFmpeg color presets (Teal/Orange, Moody, Vintage). |
| **True Video Transitions (Fade/Dissolve)** | **PARTIALLY IMPLEMENTED** | Replace concat copy with FFmpeg `xfade` / filter_complex transitions. |
| **Configurable TTS Architecture** | **PARTIALLY IMPLEMENTED** | Implement abstract `TTSProvider`, Piper adapter, and rate control. |
| **Background Music & Ducking** | **MISSING** | Add music library, FFmpeg `sidechaincompress`/`amix` ducking, and `loudnorm`. |
| **Subtitle Design Presets** | **PARTIALLY IMPLEMENTED** | Implement 4 social caption presets, font bundling, and SRT export. |
| **Editor Live Preview** | **PARTIALLY IMPLEMENTED** | Upgrade preview to render real media, styling, and video seeker. |
| **Prompt-to-Video Director** | **MISSING** | Build multi-stage orchestrator with step-by-step editing. |
| **Reusable Production Templates** | **MISSING** | Implement 8 renderable industry templates. |
| **Bulk Video Generator** | **MISSING** | Implement queue, variations, retry, and cancellation. |
| **Reverse Engineering Research** | **MISSING** | Document HeyGen, Kling, Runway, and CapCut architectural studies. |

---

## 4. Remediation Plan

1. **Phase 1:** Upgrade Video & Media Engine with real video ingestion, smart aspect-ratio fitting, cinematic color presets, and true `xfade` transitions.
2. **Phase 2:** Implement the pluggable `TTSProvider` architecture (SAPI5, Piper TTS adapter, cloud fallback) and master audio ducking engine (`amix` + `sidechaincompress` + `loudnorm`).
3. **Phase 3:** Upgrade Subtitle Engine with 4 professional caption presets, phrase-based pacing, and SRT/ASS download endpoints.
4. **Phase 4:** Build Video Editor V2 with scene reordering, media library, inspector panel, real media preview, and live subtitle toggle.
5. **Phase 5:** Build Prompt-to-Video Director, reusable industry templates, and bulk generation system.
6. **Phase 6:** Implement generic AI provider architecture, reverse engineering research documentation, automated quality assurance tests, and updated startup scripts.
