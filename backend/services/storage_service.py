import os
import uuid
from pathlib import Path
from typing import Tuple, Optional
from fastapi import UploadFile, HTTPException
from backend.config import UPLOADS_DIR
from backend.database.db import get_db_connection

ALLOWED_EXTENSIONS = {
    ".png", ".jpg", ".jpeg", ".webp",
    ".mp3", ".wav", ".m4a", ".ogg", ".webm",
    ".mp4", ".mov"
}
MAX_FILE_SIZE = 50 * 1024 * 1024  # 50 MB limit for safety on 8GB RAM machines

class StorageService:
    @staticmethod
    def is_safe_path(base_dir: Path, target_path: Path) -> bool:
        """Ensure target_path does not escape base_dir (prevent directory traversal)."""
        try:
            resolved_base = base_dir.resolve()
            resolved_target = target_path.resolve()
            return resolved_base in resolved_target.parents or resolved_base == resolved_target
        except Exception:
            return False

    @classmethod
    async def save_upload(cls, file: UploadFile) -> Tuple[str, str, str]:
        """
        Saves uploaded file securely to UPLOADS_DIR.
        Returns (media_id, relative_url, absolute_path).
        """
        if not file.filename:
            raise HTTPException(status_code=400, detail="Filename cannot be empty")

        filename = Path(file.filename).name  # Sanitize basename
        ext = Path(filename).suffix.lower()

        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400, 
                detail=f"Unsupported file format '{ext}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}"
            )

        media_id = str(uuid.uuid4())
        safe_filename = f"{media_id}_{filename}"
        target_path = UPLOADS_DIR / safe_filename

        if not cls.is_safe_path(UPLOADS_DIR, target_path):
            raise HTTPException(status_code=400, detail="Invalid file destination path")

        content = await file.read()
        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(status_code=413, detail=f"File exceeds maximum allowed size of 50MB")

        with open(target_path, "wb") as f:
            f.write(content)

        media_type = "video" if ext in {".mp4", ".mov", ".webm"} else ("audio" if ext in {".mp3", ".wav", ".m4a", ".ogg"} else "image")

        conn = get_db_connection()
        try:
            with conn:
                conn.execute(
                    """
                    INSERT INTO media (id, filename, original_name, file_path, media_type, file_size)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (media_id, safe_filename, filename, str(target_path), media_type, len(content))
                )
        finally:
            conn.close()

        relative_url = f"/api/media/files/{safe_filename}"
        return media_id, relative_url, str(target_path)

    @classmethod
    def get_media_by_id(cls, media_id: str) -> Optional[dict]:
        conn = get_db_connection()
        try:
            row = conn.execute("SELECT * FROM media WHERE id = ?", (media_id,)).fetchone()
            if row:
                return dict(row)
            return None
        finally:
            conn.close()

    @classmethod
    def delete_media(cls, media_id: str) -> bool:
        conn = get_db_connection()
        try:
            row = conn.execute("SELECT * FROM media WHERE id = ?", (media_id,)).fetchone()
            if not row:
                return False
            fp = Path(row["file_path"])
            if fp.exists() and cls.is_safe_path(UPLOADS_DIR, fp):
                try:
                    fp.unlink()
                except Exception:
                    pass
            with conn:
                cur = conn.execute("DELETE FROM media WHERE id = ?", (media_id,))
                return cur.rowcount > 0
        finally:
            conn.close()
