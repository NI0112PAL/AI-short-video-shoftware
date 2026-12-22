import sqlite3
from typing import Generator
from backend.config import DB_PATH
from backend.database.schema import ALL_SCHEMAS

def get_db_connection() -> sqlite3.Connection:
    """Returns a SQLite connection with row factory enabled."""
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def run_migrations(conn: sqlite3.Connection):
    """Safely adds new V2 columns if upgrading an existing SQLite database."""
    # Check projects table columns
    cur = conn.cursor()
    cur.execute("PRAGMA table_info(projects);")
    existing_proj_cols = {row["name"] for row in cur.fetchall()}

    proj_migrations = [
        ("voice_provider", "TEXT DEFAULT 'auto'"),
        ("speech_rate", "REAL DEFAULT 1.0"),
        ("speech_pitch", "REAL DEFAULT 1.0"),
        ("subtitle_style", "TEXT DEFAULT 'social_bold'"),
        ("color_preset", "TEXT DEFAULT 'none'"),
        ("bgm_track", "TEXT DEFAULT 'ambient_cinematic.wav'")
    ]
    for col, col_type in proj_migrations:
        if col not in existing_proj_cols:
            try:
                conn.execute(f"ALTER TABLE projects ADD COLUMN {col} {col_type};")
            except Exception:
                pass

    # Check scenes table columns
    cur.execute("PRAGMA table_info(scenes);")
    existing_scene_cols = {row["name"] for row in cur.fetchall()}

    scene_migrations = [
        ("color_preset", "TEXT DEFAULT 'none'"),
        ("crop_mode", "TEXT DEFAULT 'cover'"),
        ("custom_audio_path", "TEXT DEFAULT ''")
    ]
    for col, col_type in scene_migrations:
        if col not in existing_scene_cols:
            try:
                conn.execute(f"ALTER TABLE scenes ADD COLUMN {col} {col_type};")
            except Exception:
                pass

def init_db():
    """Initializes tables, schema, and runs migrations."""
    conn = get_db_connection()
    try:
        with conn:
            for query in ALL_SCHEMAS:
                conn.execute(query)
            run_migrations(conn)
    finally:
        conn.close()

# Auto-initialize on import
init_db()
