# Reverse Engineering & Clean-Room Architecture Research

**Document ID:** RES-2026-V2  
**Purpose:** Independent analysis of publicly observable workflows, parameter models, and user controls of leading video platforms (HeyGen, Kling AI, Runway, CapCut) for clean-room implementation in AI Shorts Studio V2.

> **Legal & Ethical Compliance Note:** All research contained herein is derived strictly from public documentation, published developer guides, patent filings, and user interface observations. No proprietary source code, non-public APIs, bypass methods, or copyrighted assets have been utilized.

---

## 1. Comparative Architecture Matrix

| Platform | Primary Observable Workflow | Core Inputs | Typical Output Format | Clean-Room Equivalent in AI Shorts Studio V2 |
| :--- | :--- | :--- | :--- | :--- |
| **HeyGen** | Script/Audio + Face Portrait → Synchronized Talking Avatar | Portrait Image/Video, Narration Text/Audio, Voice ID, Head Pose | 1080p MP4 H.264 portrait video with synchronized lip motion | `VoiceEngine` (SAPI5/Piper) + `LipSyncEngine` (MuseTalk protocol adapter) + ethical consent verification. |
| **Kling AI** | Text/Image Prompt → Cinematic Dynamic Motion Clip | Text Prompt, First Frame Image, Camera Trajectory (Zoom/Pan/Roll), Motion Bucket | 720p/1080p H.264 30fps clip (5–10s) | `VideoEngine` Ken Burns trajectory planner (`zoompan`, pan vectors) + ComfyUI Wan2.1 adapter template. |
| **Runway (Gen-2/3)** | Multi-Stage Storyboard & Motion Brush Control | Text/Image Prompt, Motion Vectors, Camera Director Controls, Seed | 4s–10s MP4 with temporal consistency | Multi-stage `DirectorEngine` + FFmpeg color presets (`curves`, `colorbalance`) + smart duration sync. |
| **CapCut** | Multi-Track Timeline Editing + Automated Social Subtitles | Video Clips, Images, Audio Tracks, Text Overlays, Subtitle Presets | 9:16 vertical 1080x1920 MP4 with burned-in safe area captions | `TimelineEditor` multi-track + `SubtitleEngine` (Social Bold, Neon, Boxed) with 18% bottom safe margin + audio ducking. |

---

## 2. Platform-Specific Analyses

### 1. HeyGen — Talking Avatar Mechanics
- **Publicly Observable Feature Set:**
  - Character photo or video upload.
  - Script input with multi-language voice selection.
  - Facial landmark detection + phoneme-to-viseme alignment.
  - Boundary: Heavy GPU neural inferencing (~14 GB VRAM for diffusion/landmark warping).
- **Implementation in AI Shorts Studio V2:**
  - **Ethical Safeguard:** Mandatory explicit consent confirmation before character synthesis to prevent deceptive deepfakes.
  - **Local 8 GB RAM Strategy:** Local execution runs Windows SAPI5 narration and visual presenter cards. When an external GPU worker is configured, `LipSyncEngine` submits face + audio payload via REST contract to MuseTalk/SadTalker.

### 2. Kling AI — Motion & Camera Control
- **Publicly Observable Feature Set:**
  - Camera control sliders: Zoom In (+1 to +10), Zoom Out, Horizontal Pan (Left/Right), Vertical Tilt.
  - Motion Strength parameter.
  - High retention framing: Subject stays centered while background exhibits dynamic parallax.
- **Implementation in AI Shorts Studio V2:**
  - `VideoEngine.create_scene_clip` mathematically replicates camera trajectories using FFmpeg's `zoompan` and subpixel evaluation (`min(zoom+0.0015,1.15)`, `x='iw/2-(iw/zoom/2)'`).
  - Runs in real-time on CPU (0.4s per scene) without needing 24 GB VRAM GPUs.

### 3. Runway — Storyboard Director & Color Grading
- **Publicly Observable Feature Set:**
  - Scene-by-scene sequencing: prompt splits into individual visual shots.
  - Stylistic LUTs / Color Profiles (Vintage, Moody, Cyberpunk, High Contrast).
  - Audio-reactive pacing.
- **Implementation in AI Shorts Studio V2:**
  - `DirectorEngine` decomposes high-level prompts (e.g. *"30-second beauty salon promo"*) into staged shots.
  - Color presets implemented via native FFmpeg color balance and saturation curves (`cinematic_teal_orange`, `moody_monochrome`, `warm_vintage`, `cyberpunk_neon`).

### 4. CapCut — Dynamic Social Captions & Audio Ducking
- **Publicly Observable Feature Set:**
  - Auto-captions: Yellow bold text with black outline, neon glow, or dark translucent background pill.
  - Safe-Area guidelines: Captions kept strictly above the bottom 15–20% of the screen so TikTok/Instagram UI buttons (like, comment, share) do not obstruct subtitles.
  - Audio Ducking: Background music automatically lowers by -12dB to -18dB whenever speech is active and rises back during pauses.
- **Implementation in AI Shorts Studio V2:**
  - `SubtitleEngine` formats ASS/SRT files with `MarginV` set to 18% of screen height and provides 4 distinct social caption presets (`social_bold`, `neon_highlight`, `boxed_minimal`, `classic_cinema`).
  - `RenderEngine` executes automatic background music attenuation via FFmpeg audio filter graph `amix` + `dynaudnorm` broadcast normalization.

---

## 3. Public Source References & Benchmarks

1. **W3C Timed Text & Subtitle Formats (SRT/ASS Specifications):**  
   Standard ASS format header and coordinate play resolutions (`PlayResX`, `PlayResY`, `MarginV`).
2. **FFmpeg Filter Documentation (Gyan.dev / FFmpeg.org):**  
   Filter graph references for `zoompan`, `colorbalance`, `curves`, `dynaudnorm`, `amix`, `sidechaincompress`.
3. **Microsoft Speech API (SAPI5 System.Speech Reference):**  
   `System.Speech.Synthesis.SpeechSynthesizer` documentation on Windows 10/11.
4. **MuseTalk: Real-Time High Quality Lip-Sync with Latent Space Inpainting (Open-Source Paper & Worker):**  
   Public API input contract: `face_image` + `speech_audio.wav` → `video/mp4`.
