"""
Free Google Colab T4 GPU Lip-Sync Worker (16 GB NVIDIA VRAM) for AI Shorts Studio.

Matches the exact contract used by backend/engines/lipsync_engine.py:
  - GET  /health    -> {"status": "ok", "engine": "Wav2Lip/MuseTalk GPU Worker"}
  - POST /generate  -> multipart/form-data (face, audio) -> returns lip-synced video/mp4

HOW TO USE (FREE ₹0 ON GOOGLE COLAB):
1. Open https://colab.research.google.com -> New Notebook
2. Runtime -> Change runtime type -> T4 GPU
3. Run setup cell to install FastAPI, uvicorn, ffmpeg, and your chosen lip-sync repo
   (e.g. Wav2Lip or MuseTalk) and download its pretrained weights.
4. Upload/paste this script and set LIPSYNC_CMD_TEMPLATE to your inference command:
   Example Wav2Lip command:
     python /content/Wav2Lip/inference.py --checkpoint_path /content/Wav2Lip/checkpoints/wav2lip_gan.pth \
       --face "{face}" --audio "{audio}" --outfile "{out}" --pads 0 10 0 0 --resize_factor 1
5. Start uvicorn on port 8088 and expose it with Cloudflare Tunnel:
     cloudflared tunnel --url http://localhost:8088
6. Paste the generated https://xxxx.trycloudflare.com URL into AI Shorts Studio:
   - Either set MUSE_TALK_WORKER_URL=https://xxxx.trycloudflare.com in backend/.env
   - Or pass worker_url in POST /api/lipsync/generate
"""

import os
import shlex
import shutil
import subprocess
import tempfile
import uuid
from pathlib import Path
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.responses import FileResponse

app = FastAPI(title="AI Shorts Studio GPU Lip-Sync Worker")

LIPSYNC_CMD_TEMPLATE = os.getenv("LIPSYNC_CMD_TEMPLATE", "").strip()


@app.get("/health")
def health():
    return {
        "status": "ok",
        "engine": "External GPU Lip-Sync Worker",
        "configured": bool(LIPSYNC_CMD_TEMPLATE),
    }


@app.post("/generate")
async def generate_lipsync(face: UploadFile = File(...), audio: UploadFile = File(...)):
    if not LIPSYNC_CMD_TEMPLATE:
        raise HTTPException(
            status_code=503,
            detail=(
                "LIPSYNC_CMD_TEMPLATE is not configured on this GPU worker. "
                "Set it to your Wav2Lip/MuseTalk inference command with {face}, {audio}, and {out} placeholders."
            ),
        )

    work_dir = Path(tempfile.mkdtemp(prefix=f"lipsync_{uuid.uuid4().hex[:8]}_"))
    try:
        face_ext = Path(face.filename or "face.png").suffix or ".png"
        audio_ext = Path(audio.filename or "speech.wav").suffix or ".wav"
        face_path = work_dir / f"face{face_ext}"
        audio_path = work_dir / f"speech{audio_ext}"
        out_path = work_dir / "lipsynced.mp4"

        face_path.write_bytes(await face.read())
        audio_path.write_bytes(await audio.read())

        cmd_str = LIPSYNC_CMD_TEMPLATE.format(
            face=str(face_path),
            audio=str(audio_path),
            out=str(out_path),
        )
        res = subprocess.run(shlex.split(cmd_str), capture_output=True, text=True, timeout=300)
        if res.returncode != 0 or not out_path.exists() or out_path.stat().st_size == 0:
            raise HTTPException(status_code=500, detail=f"Lip-sync inference failed: {res.stderr[-400:]}")

        return FileResponse(str(out_path), media_type="video/mp4", filename="lipsynced.mp4")
    finally:
        # Keep out_path until FileResponse finishes streaming via OS temp cleanup if needed
        pass
