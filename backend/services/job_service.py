import uuid
import threading
import queue
from datetime import datetime, timezone
from typing import Optional, Dict, Any, List, Callable
from backend.config import MAX_CPU_CONCURRENCY
from backend.database.db import get_db_connection
from backend.models.job import JobResponse

class JobService:
    _job_queue: "queue.Queue[tuple[str, Callable]]" = queue.Queue()
    _workers_started = False
    _lock = threading.Lock()

    @classmethod
    def _worker_loop(cls):
        while True:
            try:
                job_id, task_func = cls._job_queue.get()
                cls.update_job(job_id, status="running", progress=5, message="Starting task...")
                try:
                    task_func(job_id)
                except Exception as e:
                    cls.update_job(
                        job_id,
                        status="failed",
                        message="Task execution failed",
                        error_details=str(e)
                    )
                finally:
                    cls._job_queue.task_done()
            except Exception:
                pass

    @classmethod
    def ensure_workers(cls):
        with cls._lock:
            if not cls._workers_started:
                # Limit active concurrent workers based on MAX_CPU_CONCURRENCY (default 1 for 8GB RAM)
                for _ in range(max(1, MAX_CPU_CONCURRENCY)):
                    t = threading.Thread(target=cls._worker_loop, daemon=True)
                    t.start()
                cls._workers_started = True

    @classmethod
    def create_job(cls, project_id: Optional[str], job_type: str) -> JobResponse:
        cls.ensure_workers()
        job_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()
        conn = get_db_connection()
        try:
            with conn:
                conn.execute(
                    """
                    INSERT INTO jobs (id, project_id, job_type, status, progress, message, created_at, updated_at)
                    VALUES (?, ?, ?, 'queued', 0, 'Job queued in background runner', ?, ?)
                    """,
                    (job_id, project_id, job_type, now, now)
                )
            return cls.get_job(job_id)
        finally:
            conn.close()

    @classmethod
    def enqueue_job(cls, job_id: str, task_func: Callable[[str], None]):
        cls.ensure_workers()
        cls._job_queue.put((job_id, task_func))

    @classmethod
    def get_job(cls, job_id: str) -> Optional[JobResponse]:
        conn = get_db_connection()
        try:
            r = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
            if not r:
                return None
            return JobResponse(
                id=r["id"],
                project_id=r["project_id"],
                job_type=r["job_type"],
                status=r["status"],
                progress=r["progress"],
                message=r["message"],
                output_path=r["output_path"] or "",
                error_details=r["error_details"] or "",
                created_at=str(r["created_at"]),
                updated_at=str(r["updated_at"])
            )
        finally:
            conn.close()

    @classmethod
    def update_job(
        cls,
        job_id: str,
        status: Optional[str] = None,
        progress: Optional[int] = None,
        message: Optional[str] = None,
        output_path: Optional[str] = None,
        error_details: Optional[str] = None
    ):
        fields = []
        values = []
        if status is not None:
            fields.append("status = ?")
            values.append(status)
        if progress is not None:
            fields.append("progress = ?")
            values.append(progress)
        if message is not None:
            fields.append("message = ?")
            values.append(message)
        if output_path is not None:
            fields.append("output_path = ?")
            values.append(output_path)
        if error_details is not None:
            fields.append("error_details = ?")
            values.append(error_details)

        if not fields:
            return

        now = datetime.now(timezone.utc).isoformat()
        fields.append("updated_at = ?")
        values.append(now)
        values.append(job_id)

        conn = get_db_connection()
        try:
            with conn:
                conn.execute(
                    f"UPDATE jobs SET {', '.join(fields)} WHERE id = ?",
                    values
                )
        finally:
            conn.close()

    @classmethod
    def list_recent_jobs(cls, limit: int = 10) -> List[JobResponse]:
        conn = get_db_connection()
        try:
            rows = conn.execute(
                "SELECT * FROM jobs ORDER BY created_at DESC LIMIT ?",
                (limit,)
            ).fetchall()
            return [
                JobResponse(
                    id=r["id"],
                    project_id=r["project_id"],
                    job_type=r["job_type"],
                    status=r["status"],
                    progress=r["progress"],
                    message=r["message"],
                    output_path=r["output_path"] or "",
                    error_details=r["error_details"] or "",
                    created_at=str(r["created_at"]),
                    updated_at=str(r["updated_at"])
                )
                for r in rows
            ]
        finally:
            conn.close()
