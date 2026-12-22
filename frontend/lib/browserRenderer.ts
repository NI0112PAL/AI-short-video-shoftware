import { Project, Scene } from "./types";
import { getMediaFileUrl } from "./api";
import { getMatchedGraphicsForVoice } from "./modelsCatalog";
import { detectVoiceFromText } from "./voiceMatcher";

function getCanvasFilter(preset?: string): string {
  switch (preset) {
    case "natural_realism":
      return "contrast(1.03) saturate(1.02) brightness(1.01)";
    case "soft_daylight":
      return "contrast(1.04) saturate(1.03) brightness(1.02)";
    case "cinematic_teal_orange":
      return "contrast(1.14) saturate(1.22)";
    case "moody_monochrome":
      return "grayscale(1) contrast(1.22)";
    case "warm_vintage":
      return "sepia(0.32) contrast(1.06) brightness(0.97)";
    case "cyberpunk_neon":
      return "saturate(1.7) contrast(1.22)";
    case "dramatic_bleach":
      return "contrast(1.35) saturate(0.55)";
    default:
      return "none";
  }
}

function getPaletteColors(graphicsId: string): [string, string, string] {
  switch (graphicsId) {
    case "royal_heritage":
      return ["#1f0e10", "#5c2418", "#f5c65c"];
    case "soft_editorial":
      return ["#1e1a22", "#483a4c", "#f4d0d6"];
    case "dynamic_commercial":
      return ["#0b1824", "#164463", "#38bdf8"];
    case "bright_storybook":
      return ["#0f2540", "#24639e", "#fbbf24"];
    case "pastel_wonder":
      return ["#281632", "#6d3d78", "#f9a8d4"];
    default:
      return ["#0e1118", "#242c3a", "#a78bfa"];
  }
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = (text || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let line = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = `${line} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines;
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function drawSubtitle(
  ctx: CanvasRenderingContext2D,
  text: string,
  style: string,
  width: number,
  height: number
) {
  const clean = (text || "").trim();
  if (!clean) return;

  ctx.save();
  const fontSize = Math.max(22, Math.round(height * 0.028));
  ctx.font = `700 ${fontSize}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const lines = wrapText(ctx, clean, width * 0.84).slice(0, 3);
  const lineH = Math.round(fontSize * 1.32);
  const safeBottom = height * 0.84;
  const startY = safeBottom - ((lines.length - 1) * lineH) / 2;

  if (style === "boxed_minimal" || style === "neon_highlight") {
    const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const padX = 24;
    const padY = 14;
    const boxW = Math.min(width * 0.92, maxLineW + padX * 2);
    const boxH = lines.length * lineH + padY * 2;
    const boxX = (width - boxW) / 2;
    const boxY = startY - (lines.length * lineH) / 2 - padY + lineH / 2;

    ctx.fillStyle = style === "neon_highlight" ? "rgba(0,0,0,0.82)" : "rgba(12,14,20,0.86)";
    ctx.strokeStyle = style === "neon_highlight" ? "#00f0ff" : "rgba(255,255,255,0.18)";
    ctx.lineWidth = style === "neon_highlight" ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = style === "neon_highlight" ? "#00f0ff" : "#ffffff";
    lines.forEach((l, i) => ctx.fillText(l, width / 2, startY + i * lineH));
  } else if (style === "classic_cinema") {
    ctx.font = `italic 600 ${Math.round(fontSize * 0.92)}px Georgia, serif`;
    ctx.shadowColor = "rgba(0,0,0,0.9)";
    ctx.shadowBlur = 6;
    ctx.fillStyle = "#f8e7b9";
    lines.forEach((l, i) => ctx.fillText(l, width / 2, startY + i * lineH));
  } else {
    // social_bold
    ctx.lineWidth = Math.max(5, Math.round(fontSize * 0.22));
    ctx.strokeStyle = "#000000";
    ctx.fillStyle = "#ffe600";
    lines.forEach((l, i) => {
      const y = startY + i * lineH;
      ctx.strokeText(l.toUpperCase(), width / 2, y);
      ctx.fillText(l.toUpperCase(), width / 2, y);
    });
  }
  ctx.restore();
}

export async function renderProjectInBrowser(
  project: Project,
  scenes: Scene[],
  onProgress: (pct: number, message: string) => void
): Promise<{ blob: Blob; url: string; extension: string }> {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    throw new Error("Browser video recording (MediaRecorder) is not supported in this browser.");
  }
  if (!scenes.length) {
    throw new Error("Add at least one scene before rendering.");
  }

  const isVertical = project.aspect_ratio !== "16:9";
  const width = isVertical ? 720 : 1280;
  const height = isVertical ? 1280 : 720;
  const fps = 24;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not initialize HTML5 Canvas renderer.");

  onProgress(5, "Loading scenes and visual assets...");

  // Preload images (videos draw directly if needed; fallback cleanly to styled slide)
  const loadedImages: Array<HTMLImageElement | null> = [];
  for (const s of scenes) {
    const url = getMediaFileUrl(s.media_path || "");
    const isVideo = /\.(mp4|mov|webm|avi|mkv)$/i.test(s.media_path || "");
    if (url && !isVideo) {
      loadedImages.push(await loadImage(url));
    } else {
      loadedImages.push(null);
    }
  }

  const mimeCandidates = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";
  const stream = canvas.captureStream(fps);
  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2_500_000 })
    : new MediaRecorder(stream);

  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const donePromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
    recorder.onerror = () => reject(new Error("MediaRecorder failed during browser video render."));
  });

  recorder.start(250);

  const totalDur = scenes.reduce((sum, s) => sum + Math.max(1.5, Math.min(20, Number(s.duration_seconds) || 5)), 0);
  let elapsedTotal = 0;

  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    const dur = Math.max(1.5, Math.min(20, Number(sc.duration_seconds) || 5));
    const img = loadedImages[i];
    const det = detectVoiceFromText(sc.dialogue || sc.subtitle || "");
    const gm = getMatchedGraphicsForVoice(project.narrator_voice === "auto_text" ? det.voice_id : project.narrator_voice);
    const [colStart, colMid, colAccent] = getPaletteColors(gm.id);
    const filter = getCanvasFilter(sc.color_preset && sc.color_preset !== "none" ? sc.color_preset : project.color_preset);
    const totalFrames = Math.max(1, Math.round(dur * fps));
    const spokenSubtitle = project.narrator_voice === "auto_text" ? det.spoken_text : (sc.subtitle || sc.dialogue);

    onProgress(
      Math.min(95, Math.round(10 + (elapsedTotal / totalDur) * 82)),
      `Rendering scene ${i + 1} of ${scenes.length}...`
    );

    for (let f = 0; f < totalFrames; f++) {
      const t = f / Math.max(1, totalFrames - 1);
      ctx.save();
      ctx.filter = filter;

      if (img) {
        // Compute cover/contain/stretch framing with face-safe upper-center anchor
        let scale = 1.0;
        let offsetX = 0;
        if (sc.camera_movement === "subtle_push") scale = 1.0 + t * 0.045;
        else if (sc.camera_movement === "slow_zoom") scale = 1.0 + t * 0.10;
        else if (sc.camera_movement === "zoom_out") scale = 1.10 - t * 0.10;
        else if (sc.camera_movement === "pan_left") { scale = 1.08; offsetX = (0.5 - t) * width * 0.05; }
        else if (sc.camera_movement === "pan_right") { scale = 1.08; offsetX = (t - 0.5) * width * 0.05; }

        ctx.fillStyle = "#08090d";
        ctx.fillRect(0, 0, width, height);

        const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const canvasAspect = width / height;
        let dw = width;
        let dh = height;
        if (sc.crop_mode === "contain") {
          if (imgAspect > canvasAspect) { dw = width; dh = width / imgAspect; }
          else { dh = height; dw = height * imgAspect; }
        } else if (sc.crop_mode !== "stretch") {
          if (imgAspect > canvasAspect) { dh = height; dw = height * imgAspect; }
          else { dw = width; dh = width / imgAspect; }
        }
        dw *= scale;
        dh *= scale;
        const dx = (width - dw) / 2 + offsetX;
        const dy = sc.crop_mode === "cover" ? Math.min(0, (height - dh) * 0.30) : (height - dh) / 2;
        ctx.drawImage(img, dx, dy, dw, dh);
      } else {
        // Crisp matched Graphics Model slide
        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, colStart);
        grad.addColorStop(0.55, colMid);
        grad.addColorStop(1, colStart);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        // Subtle card
        const mx = width * 0.08;
        const ty = height * 0.22;
        const ch = height * 0.44;
        ctx.fillStyle = "rgba(10, 12, 19, 0.72)";
        ctx.strokeStyle = colAccent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(mx, ty, width - mx * 2, ch, 26);
        ctx.fill();
        ctx.stroke();

        // Badge
        ctx.fillStyle = colAccent;
        ctx.beginPath();
        ctx.roundRect(mx + 34, ty + 34, 150, 38, 18);
        ctx.fill();
        ctx.fillStyle = "#0a0b10";
        ctx.font = `700 18px "Segoe UI", Arial, sans-serif`;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(`SCENE ${String(i + 1).padStart(2, "0")}`, mx + 60, ty + 54);

        // Prompt / headline
        ctx.fillStyle = "#f4f5f8";
        ctx.font = `700 ${Math.round(Math.min(width, height) * 0.048)}px "Segoe UI", Arial, sans-serif`;
        const cardLines = wrapText(ctx, sc.visual_prompt || spokenSubtitle || `Scene ${i + 1}`, width - mx * 2 - 70).slice(0, 4);
        cardLines.forEach((line, li) => ctx.fillText(line, mx + 34, ty + 125 + li * 48));

        // Subtle watermark
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.font = `600 16px "Segoe UI", Arial, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText("AI SHORTS STUDIO PRO", width / 2, height - 48);
      }

      // Soft bottom vignette for subtitle legibility
      ctx.filter = "none";
      const vig = ctx.createLinearGradient(0, height * 0.62, 0, height);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(0,0,0,0.72)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, height * 0.62, width, height * 0.38);

      // Draw burned subtitles if enabled
      if (project.has_subtitles !== false) {
        drawSubtitle(ctx, spokenSubtitle, project.subtitle_style || "boxed_minimal", width, height);
      }

      // Cross-fade in/out
      const fadeFrames = Math.min(8, Math.floor(totalFrames / 4));
      let fadeAlpha = 0;
      if (f < fadeFrames) fadeAlpha = 1 - f / fadeFrames;
      else if (f > totalFrames - fadeFrames) fadeAlpha = (f - (totalFrames - fadeFrames)) / fadeFrames;
      if (fadeAlpha > 0) {
        ctx.fillStyle = `rgba(0,0,0,${Math.min(0.85, fadeAlpha)})`;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.restore();

      // Yield to event loop so MediaRecorder captures real frames smoothly
      await new Promise((r) => setTimeout(r, Math.round(1000 / fps)));
    }
    elapsedTotal += dur;
  }

  onProgress(98, "Finalizing playable video file...");
  recorder.stop();
  const blob = await donePromise;
  const url = URL.createObjectURL(blob);
  onProgress(100, "Video rendered cleanly in browser!");
  return { blob, url, extension: "webm" };
}
