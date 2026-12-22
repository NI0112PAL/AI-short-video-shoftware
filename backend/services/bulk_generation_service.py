import uuid
import threading
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
from backend.config import OUTPUT_DIR
from backend.database.db import get_db_connection
from backend.engines.director_engine import DirectorEngine
from backend.services.generation_service import GenerationService
from backend.services.job_service import JobService


class BulkGenerationService:
    """
    Persistent SQLite-backed Bulk Video Generation Manager for AI Shorts Studio.
    Processes batches of prompts sequentially while strictly respecting
    the single-concurrency CPU limit on 8GB RAM machines.
    """
    _cancel_flags: set[str] = set()
    _active_threads: Dict[str, threading.Thread] = {}
    _lock = threading.Lock()

    @classmethod
    def _now(cls) -> str:
        return datetime.now(timezone.utc).isoformat()

    @classmethod
    def create_batch(
        cls,
        prompts: Optional[List[str]] = None,
        items: Optional[List[Dict[str, Any]]] = None,
        duration: int = 30,
        aspect_ratio: str = "9:16",
        style: str = "Cinematic",
        language: str = "en",
        narrator_voice: str = "default",
        use_ollama: bool = False
    ) -> Dict[str, Any]:
        batch_id = str(uuid.uuid4())[:8]
        batch_output_dir = OUTPUT_DIR / f"bulk_{batch_id}"
        batch_output_dir.mkdir(parents=True, exist_ok=True)
        now = cls._now()

        normalized_items: List[Dict[str, Any]] = []
        if items:
            for idx, raw in enumerate(items):
                text = str(raw.get("prompt") or raw.get("topic") or "").strip()
                if not text:
                    continue
                normalized_items.append({
                    "id": f"{batch_id}_{idx + 1:02d}",
                    "item_index": idx,
                    "prompt": text,
                    "duration": int(raw.get("duration") or duration),
                    "language": str(raw.get("language") or language),
                    "aspect_ratio": str(raw.get("aspect_ratio") or aspect_ratio),
                    "style": str(raw.get("style") or style),
                    "narrator_voice": str(raw.get("narrator_voice") or narrator_voice),
                })
        elif prompts:
            for idx, p in enumerate(prompts):
                text = str(p).strip()
                if not text:
                    continue
                normalized_items.append({
                    "id": f"{batch_id}_{idx + 1:02d}",
                    "item_index": idx,
                    "prompt": text,
                    "duration": int(duration),
                    "language": str(language),
                    "aspect_ratio": str(aspect_ratio),
                    "style": str(style),
                    "narrator_voice": str(narrator_voice),
                })

        if not normalized_items:
            raise ValueError("No valid prompts provided for bulk generation.")

        conn = get_db_connection()
        try:
            with conn:
                conn.execute(
                    """
                    INSERT INTO bulk_batches (
                        id, status, duration, aspect_ratio, style, language,
                        narrator_voice, use_ollama, output_dir, created_at, updated_at
                    ) VALUES (?, 'queued', ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        batch_id, int(duration), aspect_ratio, style, language,
                        narrator_voice, 1 if use_ollama else 0, str(batch_output_dir), now, now
                    )
                )
                for item in normalized_items:
                    conn.execute(
                        """
                        INSERT INTO bulk_batch_items (
                            id, batch_id, item_index, prompt, duration, language,
                            aspect_ratio, style, narrator_voice, status, updated_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
                        """,
                        (
                            item["id"], batch_id, item["item_index"], item["prompt"],
                            item["duration"], item["language"], item["aspect_ratio"],
                            item["style"], item["narrator_voice"], now
                        )
                    )
        finally:
            conn.close()

        cls._start_worker(batch_id)
        return cls.get_batch(batch_id)  # type: ignore[return-value]

    @classmethod
    def _start_worker(cls, batch_id: str):
        with cls._lock:
            existing = cls._active_threads.get(batch_id)
            if existing and existing.is_alive():
                return
            cls._cancel_flags.discard(batch_id)
            t = threading.Thread(target=cls._process_batch, args=(batch_id,), daemon=True)
            cls._active_threads[batch_id] = t
            t.start()

    @classmethod
    def _update_item(cls, item_id: str, **fields):
        if not fields:
            return
        fields["updated_at"] = cls._now()
        cols = ", ".join(f"{k} = ?" for k in fields.keys())
        vals = list(fields.values()) + [item_id]
        conn = get_db_connection()
        try:
            with conn:
                conn.execute(f"UPDATE bulk_batch_items SET {cols} WHERE id = ?", vals)
        finally:
            conn.close()

    @classmethod
    def _update_batch_status(cls, batch_id: str, status: str):
        conn = get_db_connection()
        try:
            with conn:
                conn.execute(
                    "UPDATE bulk_batches SET status = ?, updated_at = ? WHERE id = ?",
                    (status, cls._now(), batch_id)
                )
        finally:
            conn.close()

    @classmethod
    def _process_batch(cls, batch_id: str):
        batch = cls.get_batch(batch_id)
        if not batch:
            return

        cls._update_batch_status(batch_id, "processing")
        use_ollama = bool(batch.get("use_ollama", False))

        for item in batch["items"]:
            if item["status"] not in {"pending"}:
                continue

            with cls._lock:
                cancelled = batch_id in cls._cancel_flags
            if cancelled:
                cls._update_item(item["id"], status="cancelled")
                continue

            cls._update_item(item["id"], status="generating", error="")

            try:
                res = DirectorEngine.create_directed_project(
                    user_prompt=item["prompt"],
                    use_ollama=use_ollama,
                    duration=item["duration"],
                    language=item["language"],
                    aspect_ratio=item["aspect_ratio"],
                    style=item["style"],
                    narrator_voice=item["narrator_voice"],
                    variation_seed=item["item_index"]
                )
                project = res["project"]
                cls._update_item(item["id"], project_id=project.id)

                job = GenerationService.start_render_pipeline(project.id)
                cls._update_item(item["id"], job_id=job.id)

                while True:
                    cur_job = JobService.get_job(job.id)
                    if not cur_job:
                        cls._update_item(item["id"], status="failed", error="Render job record lost.")
                        break
                    if cur_job.status in {"completed", "failed"}:
                        if cur_job.status == "completed":
                            cls._update_item(
                                item["id"],
                                status="completed",
                                output_video_path=cur_job.output_path or "",
                                error=""
                            )
                        else:
                            cls._update_item(
                                item["id"],
                                status="failed",
                                error=cur_job.error_details or cur_job.message
                            )
                        break
                    threading.Event().wait(1.5)
            except Exception as e:
                cls._update_item(item["id"], status="failed", error=str(e))

        with cls._lock:
            was_cancelled = batch_id in cls._cancel_flags
            cls._cancel_flags.discard(batch_id)
            cls._active_threads.pop(batch_id, None)

        cls._update_batch_status(batch_id, "cancelled" if was_cancelled else "completed")

    @classmethod
    def _serialize_batch(cls, row: Any, item_rows: List[Any]) -> Dict[str, Any]:
        items = []
        completed = 0
        failed = 0
        cancelled = 0
        for ir in item_rows:
            d = dict(ir)
            if d["status"] == "completed":
                completed += 1
            elif d["status"] == "failed":
                failed += 1
            elif d["status"] == "cancelled":
                cancelled += 1
            items.append({
                "id": d["id"],
                "item_id": d["id"],
                "item_index": d["item_index"],
                "prompt": d["prompt"],
                "duration": d["duration"],
                "language": d["language"],
                "aspect_ratio": d["aspect_ratio"],
                "style": d["style"],
                "narrator_voice": d["narrator_voice"],
                "project_id": d["project_id"] or None,
                "job_id": d["job_id"] or None,
                "status": d["status"],
                "output_video_path": d["output_video_path"] or None,
                "error": d["error"] or None
            })

        total = len(items)
        b = dict(row)
        return {
            "batch_id": b["id"],
            "status": b["status"],
            "duration": b["duration"],
            "aspect_ratio": b["aspect_ratio"],
            "style": b["style"],
            "language": b["language"],
            "narrator_voice": b["narrator_voice"],
            "use_ollama": bool(b["use_ollama"]),
            "output_dir": b["output_dir"],
            "created_at": str(b["created_at"]),
            "updated_at": str(b["updated_at"]),
            # Canonical + frontend-friendly aliases
            "total_items": total,
            "completed_items": completed,
            "failed_items": failed,
            "cancelled_items": cancelled,
            "total_jobs": total,
            "completed_jobs": completed,
            "failed_jobs": failed,
            "items": items,
            "jobs": items
        }

    @classmethod
    def get_batch(cls, batch_id: str) -> Optional[Dict[str, Any]]:
        conn = get_db_connection()
        try:
            row = conn.execute("SELECT * FROM bulk_batches WHERE id = ?", (batch_id,)).fetchone()
            if not row:
                return None
            item_rows = conn.execute(
                "SELECT * FROM bulk_batch_items WHERE batch_id = ? ORDER BY item_index ASC",
                (batch_id,)
            ).fetchall()
            return cls._serialize_batch(row, item_rows)
        finally:
            conn.close()

    @classmethod
    def list_batches(cls, limit: int = 20) -> List[Dict[str, Any]]:
        conn = get_db_connection()
        try:
            rows = conn.execute(
                "SELECT * FROM bulk_batches ORDER BY created_at DESC LIMIT ?",
                (limit,)
            ).fetchall()
            results = []
            for row in rows:
                item_rows = conn.execute(
                    "SELECT * FROM bulk_batch_items WHERE batch_id = ? ORDER BY item_index ASC",
                    (row["id"],)
                ).fetchall()
                results.append(cls._serialize_batch(row, item_rows))
            return results
        finally:
            conn.close()

    @classmethod
    def cancel_batch(cls, batch_id: str) -> bool:
        batch = cls.get_batch(batch_id)
        if not batch:
            return False
        with cls._lock:
            cls._cancel_flags.add(batch_id)
        conn = get_db_connection()
        try:
            with conn:
                conn.execute(
                    "UPDATE bulk_batch_items SET status = 'cancelled', updated_at = ? WHERE batch_id = ? AND status = 'pending'",
                    (cls._now(), batch_id)
                )
                conn.execute(
                    "UPDATE bulk_batches SET status = 'cancelled', updated_at = ? WHERE id = ?",
                    (cls._now(), batch_id)
                )
        finally:
            conn.close()
        return True

    @classmethod
    def retry_failed(cls, batch_id: str) -> Optional[Dict[str, Any]]:
        batch = cls.get_batch(batch_id)
        if not batch:
            return None
        conn = get_db_connection()
        try:
            with conn:
                cur = conn.execute(
                    """
                    UPDATE bulk_batch_items
                    SET status = 'pending', error = '', updated_at = ?
                    WHERE batch_id = ? AND status IN ('failed', 'cancelled')
                    """,
                    (cls._now(), batch_id)
                )
                if cur.rowcount > 0:
                    conn.execute(
                        "UPDATE bulk_batches SET status = 'queued', updated_at = ? WHERE id = ?",
                        (cls._now(), batch_id)
                    )
        finally:
            conn.close()
        cls._start_worker(batch_id)
        return cls.get_batch(batch_id)
