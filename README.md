# AI Shorts Studio 🎬 Pro

> **A modular, production-oriented application for creating viral short videos on Windows with local CPU-safe rendering, deterministic scripting, Windows speech narration, and modular AI integrations.**
>
> **लोकल विंडोज पीसी पर बिना किसी महंगे जीपीयू (GPU) या पेड एपीआई (Paid API) के वायरल शॉर्ट वीडियो बनाने का एक संपूर्ण सॉफ्टवेयर।**

---

## 📑 Table of Contents (विषय सूची)

1. [Project Overview (प्रोजेक्ट परिचय)](#project-overview)
2. [Hardware & Budget Compatibility (8 GB RAM & ₹0 Budget)](#hardware--budget-compatibility)
3. [System Architecture (सिस्टम संरचना)](#system-architecture)
4. [Engine Capabilities & Availability (इंजनों की क्षमता और स्थिति)](#engine-capabilities--availability)
5. [Windows Installation & Setup (इंस्टॉलेशन निर्देश)](#windows-installation--setup)
6. [Startup Instructions (सॉफ्टवेयर चालू करने का तरीका)](#startup-instructions)
7. [How to Create Your First Video (पहला वीडियो कैसे बनाएं)](#how-to-create-your-first-video)
8. [Optional External AI Integrations (वैकल्पिक एआई इंटीग्रेशन)](#optional-external-ai-integrations)
   - [Configuring Ollama (लोकल एलएलएम)](#configuring-ollama)
   - [Configuring ComfyUI (एक्सटर्नल जीपीयू वर्कर)](#configuring-comfyui)
   - [Talking Avatars & Lip-Sync Protocol](#talking-avatars--lip-sync-protocol)
9. [Troubleshooting & Gotchas (समस्या समाधान)](#troubleshooting--gotchas)
10. [Resource Safety & 8 GB RAM Guidelines](#resource-safety--8-gb-ram-guidelines)
11. [Ethics, Legal & Commercial Licensing](#ethics-legal--commercial-licensing)
12. [Development Roadmap](#development-roadmap)

---

## 1. Project Overview

**AI Shorts Studio** independently implements capabilities inspired by industry-leading video tools:

- **HeyGen Inspiration:** Presenter avatars, local voice narration, and modular lip-sync adapter.
- **Kling & Runway Inspiration:** Prompt-to-video scene generation, visual prompts, and camera movements (zoom in, zoom out, pan).
- **CapCut Inspiration:** Multi-track timeline, scene sequencing, safe-area social media subtitles, audio ducking, and MP4 export.

Built entirely with **free, open-source technologies**:
- **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS, Lucide icons.
- **Backend:** Python FastAPI, SQLite, Pydantic, Pillow, and native FFmpeg subprocess piping.

---

## 2. Hardware & Budget Compatibility

This software is specifically engineered for:
- **Operating System:** Windows 10 / 11 (64-bit)
- **Memory (RAM):** 8 GB RAM optimized (concurrency limit: 1 active render job)
- **Graphics Card:** Integrated Intel HD/UHD or AMD Radeon Graphics (no dedicated NVIDIA GPU needed)
- **Budget:** **₹0 (100% Free & Open-Source)** — No paid API keys (OpenAI, ElevenLabs, etc.) required!

> ⚠️ **Honest Engineering Guarantee:** The application never promises local neural video generation or realistic neural lip-sync on 8 GB RAM integrated graphics. GPU-heavy features run via clearly labeled external worker adapters.

---

## 3. System Architecture

```text
AI-Shorts-Studio/
├── frontend/                 # Next.js 14 App Router Studio
│   ├── app/
│   │   ├── page.tsx          # Dashboard (Metrics, Engine Status, Queue)
│   │   ├── projects/         # Project Manager (Search, Filter, Create)
│   │   ├── editor/           # Timeline & Scene Video Editor
│   │   ├── generate/         # AI Prompt-to-Video Wizard
│   │   ├── avatars/          # Talking Presenter Studio & Consent Check
│   │   └── settings/         # Diagnostics & Engine Configuration
│   ├── components/           # Reusable UI Components
│   └── lib/api.ts            # Typed Backend Client
│
├── backend/                  # FastAPI Python Application
│   ├── api/                  # RESTful API Endpoints (Projects, Scenes, Jobs)
│   ├── engines/
│   │   ├── script_engine.py      # Mode A (Deterministic) + Mode B (Ollama)
│   │   ├── storyboard_engine.py  # Duration normalization & scene timing
│   │   ├── voice_engine.py       # Windows SAPI5 Speech to WAV Synthesis
│   │   ├── video_engine.py       # FFmpeg CPU Ken Burns Zoom/Pan & Slides
│   │   ├── subtitle_engine.py    # SRT/ASS with 9:16 safe area margins
│   │   ├── render_engine.py      # End-to-end MP4 composition pipeline
│   │   └── lipsync_engine.py     # Modular lip-sync worker interface
│   ├── integrations/         # ComfyUI, Ollama & GPU detection
│   ├── database/             # SQLite schema and persistent storage
│   └── tests/                # Unit & E2E integration tests
│
├── workflows/                # Validated ComfyUI / MuseTalk template graphs
├── scripts/                  # setup_windows.ps1 & start_dev.ps1
└── README.md
```

---

## 4. Engine Capabilities & Availability

| Engine Subsystem | Local Status | Hardware Requirement | Notes |
| :--- | :--- | :--- | :--- |
| **Script Engine (Mode A)** | ✅ **Operational** | Any CPU / 8 GB RAM | Works completely offline without any model download. |
| **Script Engine (Mode B)** | ⚡ Optional | Ollama running locally | Falls back automatically to Mode A if Ollama is not active. |
| **Voice Engine** | ✅ **Operational** | Windows 10/11 SAPI5 | Native speech synthesis directly to `.wav`. |
| **Video Engine (CPU)** | ✅ **Operational** | FFmpeg in PATH | Ken Burns zoom/pan transitions, Pillow slide generation. |
| **Subtitle Engine** | ✅ **Operational** | Any CPU | Burns captions with 18% bottom safe margin for vertical Shorts. |
| **Render Engine** | ✅ **Operational** | FFmpeg CPU (720x1280) | H.264 + AAC MP4 with faststart web streaming. |
| **ComfyUI Video** | 🔌 Adapter Ready | Dedicated NVIDIA GPU | Connects to external GPU worker at `127.0.0.1:8188`. |
| **Neural Lip-Sync** | 🔌 Adapter Ready | Dedicated NVIDIA GPU | Connects to external MuseTalk GPU worker. |

---

## 5. Windows Installation & Setup (विंडोज इंस्टॉलेशन)

### Prerequisites (आवश्यक सॉफ्टवेयर):
1. **Python 3.11+** (Check *"Add python.exe to PATH"* during installation).
2. **Node.js 18+** & npm.
3. **FFmpeg**: If not installed, open PowerShell as Administrator and run:
   ```powershell
   winget install Gyan.FFmpeg
   ```

### Automated Setup (एक क्लिक सेटअप):
Open PowerShell in the project directory and run:

```powershell
.\scripts\setup_windows.ps1
```

**Hindi Explanation (सरल हिंदी में):**
> `setup_windows.ps1` स्क्रिप्ट अपने आप आपके कंप्यूटर में Python, Node.js और FFmpeg की जांच करेगी, बैकएंड के लिए वर्चुअल एनवायरनमेंट (`.venv`) बनाएगी, सारे जरूरी पैकेज इनस्टॉल करेगी और आवश्यक फोल्डर तैयार करेगी।

---

## 6. Startup Instructions (प्रोजेक्ट चालू करना)

To launch both the FastAPI backend and Next.js frontend simultaneously, run:

```powershell
.\scripts\start_dev.ps1
```

Once started, open your web browser:
- **Studio Web Interface:** [http://localhost:3000](http://localhost:3000)
- **FastAPI Backend:** [http://localhost:8000](http://localhost:8000)
- **Interactive API Documentation:** [http://localhost:8000/docs](http://localhost:8000/docs)

**Manual Startup (वैकल्पिक मैन्युअल तरीका):**
- **Terminal 1 (Backend):**
  ```powershell
  .\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
  ```
- **Terminal 2 (Frontend):**
  ```powershell
  cd frontend
  npm run dev
  ```

---

## 7. How to Create Your First Video (पहला वीडियो कैसे बनाएं)

### Step 1: Launch the AI Generator
1. Go to **AI Generator** (`http://localhost:3000/generate`).
2. Type your topic (e.g., *"3 Secrets of Human Memory"* or *"ब्रह्मांड के रहस्य"*).
3. Select your preferred style (e.g., *Cinematic* or *Educational*).
4. Select duration (15s, 30s, or 60s) and language (*English* or *Hindi*).
5. Click **Generate AI Short**.

### Step 2: Customize in the Video Editor
The application automatically creates the project and opens the **Video Editor**:
- Modify dialogue or subtitle text.
- Change camera motion (*Slow Zoom*, *Zoom Out*, *Pan Left*, *Pan Right*).
- Upload custom scene images or let the studio generate modern gradient background slides.
- Select your preferred narrator voice.

### Step 3: Render & Download
1. Click the **Render Video** button in the top right.
2. Watch real-time progress (0% → 100%) through script audio synthesis, video clip creation, stitching, and subtitle burn-in.
3. Click **Download MP4** to save your final vertical short video!

---

## 8. Optional External AI Integrations

### Configuring Ollama (Local AI Scripts)
If you want local LLM generative scripting instead of offline templates:
1. Download Ollama from [ollama.com](https://ollama.com).
2. Pull a lightweight model (recommended for 8 GB RAM):
   ```powershell
   ollama pull llama3.2:1b
   ```
3. AI Shorts Studio will automatically detect the Ollama service on `http://localhost:11434`.

### Configuring ComfyUI (External GPU Worker)
If you have access to a second PC with an NVIDIA GPU or a cloud VM:
1. Start ComfyUI with `--listen 0.0.0.0 --port 8188`.
2. Update `COMFYUI_URL` in `backend/.env`.
3. Use the templates in `workflows/text_to_video.json` or `workflows/image_to_video.json`.

---

## 9. Troubleshooting & Gotchas (समस्या समाधान)

- **FFmpeg not recognized in PowerShell:**
  Restart PowerShell or add FFmpeg's `bin` directory to your User Environment Variables PATH.
- **Hindi Voice Pronunciation:**
  Windows includes English SAPI5 voices by default (David, Zira). If you generate Hindi text without a native Hindi voice, the narrator will read Hinglish. To get authentic Hindi speech:
  *Open Windows Settings → Time & Language → Language → Add Hindi → Download Speech Package.*
- **Render Progress Stalled:**
  Ensure that anti-virus software is not blocking temporary FFmpeg subprocess executions in `data/temp/`.

---

## 10. Resource Safety & 8 GB RAM Guidelines

1. **Preset Resolution:** Defaults to **720 × 1280 (9:16)**. 1080p is available for shorter clips.
2. **Single Concurrency:** Rendering runs strictly **1 concurrent job** at a time to prevent CPU/RAM thrashing.
3. **No Memory Leaks:** FFmpeg runs via piped subprocesses without buffering complete uncompressed video frames in Python RAM.
4. **Automatic Temp Cleanup:** Intermediate frame clips and temporary WAV files are cleaned up immediately after video stitching.

---

## 11. Ethics, Legal & Commercial Licensing

- **Deepfake & Identity Protection:** The Avatar module strictly enforces explicit user authorization before processing character likenesses. Impersonation of non-consenting individuals is strictly prohibited.
- **Open-Source Codecs:** FFmpeg is distributed under LGPL/GPL. All generated video artifacts belong solely to the user.
- **Copyrighted Assets:** Users are responsible for ensuring that uploaded background music and imagery comply with relevant copyright and fair-use laws.

---

## 12. Development Roadmap

- [x] **Milestone A:** Modular project architecture, FastAPI backend, Next.js dark studio dashboard, SQLite persistence, and unit tests.
- [x] **Milestone B:** End-to-end CPU video composition pipeline (Ken Burns motion, Windows SAPI5 narration, subtitles, H.264/AAC MP4).
- [x] **Milestone C:** Interactive timeline editor, scene reordering, media uploads, HTML5 live player, and render progress polling.
- [x] **Milestone D:** External ComfyUI client adapter, Ollama client integration, and modular lip-sync worker interface.
- [ ] **Future Enhancements:** Piper TTS neural voices adapter, OpenAI Whisper speech transcription, and WebGPU hardware acceleration.

---

**Developed with ❤️ for creators, educators, and storytellers.**
