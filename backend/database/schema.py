# Database schema definition for SQLite V2
CREATE_PROJECTS_TABLE = """
CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    topic TEXT DEFAULT '',
    language TEXT DEFAULT 'en',
    duration INTEGER DEFAULT 30,
    aspect_ratio TEXT DEFAULT '9:16',
    resolution TEXT DEFAULT '720x1280',
    style TEXT DEFAULT 'Cinematic',
    narrator_voice TEXT DEFAULT 'default',
    voice_provider TEXT DEFAULT 'auto',
    speech_rate REAL DEFAULT 1.0,
    speech_pitch REAL DEFAULT 1.0,
    subtitle_style TEXT DEFAULT 'social_bold',
    color_preset TEXT DEFAULT 'none',
    bgm_track TEXT DEFAULT 'ambient_cinematic.wav',
    has_subtitles INTEGER DEFAULT 1,
    has_bgm INTEGER DEFAULT 0,
    status TEXT DEFAULT 'draft',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
"""

CREATE_SCENES_TABLE = """
CREATE TABLE IF NOT EXISTS scenes (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    scene_number INTEGER NOT NULL,
    duration_seconds REAL DEFAULT 5.0,
    dialogue TEXT DEFAULT '',
    visual_prompt TEXT DEFAULT '',
    camera_movement TEXT DEFAULT 'slow_zoom',
    transition TEXT DEFAULT 'fade',
    color_preset TEXT DEFAULT 'none',
    crop_mode TEXT DEFAULT 'cover',
    subtitle TEXT DEFAULT '',
    media_path TEXT DEFAULT '',
    custom_audio_path TEXT DEFAULT '',
    generated_audio_path TEXT DEFAULT '',
    generated_video_path TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
);
"""

CREATE_JOBS_TABLE = """
CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    job_type TEXT NOT NULL,
    status TEXT DEFAULT 'queued',
    progress INTEGER DEFAULT 0,
    message TEXT DEFAULT '',
    output_path TEXT DEFAULT '',
    error_details TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
"""

CREATE_MEDIA_TABLE = """
CREATE TABLE IF NOT EXISTS media (
    id TEXT PRIMARY KEY,
    filename TEXT NOT NULL,
    original_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    media_type TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
"""

CREATE_TEMPLATES_TABLE = """
CREATE TABLE IF NOT EXISTS templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    aspect_ratio TEXT DEFAULT '9:16',
    default_style TEXT DEFAULT 'Cinematic',
    default_subtitle_style TEXT DEFAULT 'social_bold',
    default_bgm TEXT DEFAULT 'ambient_cinematic.wav',
    scene_templates TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
"""

CREATE_CUSTOM_VOICES_TABLE = """
CREATE TABLE IF NOT EXISTS custom_voices (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    provider TEXT DEFAULT 'preset',
    base_voice_id TEXT DEFAULT '',
    language TEXT DEFAULT 'en',
    gender TEXT DEFAULT 'Custom',
    rate REAL DEFAULT 1.0,
    pitch REAL DEFAULT 1.0,
    volume INTEGER DEFAULT 100,
    sample_audio_path TEXT DEFAULT '',
    model_path TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
"""

CREATE_BULK_BATCHES_TABLE = """
CREATE TABLE IF NOT EXISTS bulk_batches (
    id TEXT PRIMARY KEY,
    status TEXT DEFAULT 'queued',
    duration INTEGER DEFAULT 30,
    aspect_ratio TEXT DEFAULT '9:16',
    style TEXT DEFAULT 'Cinematic',
    language TEXT DEFAULT 'en',
    narrator_voice TEXT DEFAULT 'default',
    use_ollama INTEGER DEFAULT 0,
    output_dir TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
"""

CREATE_BULK_BATCH_ITEMS_TABLE = """
CREATE TABLE IF NOT EXISTS bulk_batch_items (
    id TEXT PRIMARY KEY,
    batch_id TEXT NOT NULL,
    item_index INTEGER NOT NULL,
    prompt TEXT NOT NULL,
    duration INTEGER DEFAULT 30,
    language TEXT DEFAULT 'en',
    aspect_ratio TEXT DEFAULT '9:16',
    style TEXT DEFAULT 'Cinematic',
    narrator_voice TEXT DEFAULT 'default',
    project_id TEXT DEFAULT '',
    job_id TEXT DEFAULT '',
    status TEXT DEFAULT 'pending',
    output_video_path TEXT DEFAULT '',
    error TEXT DEFAULT '',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(batch_id) REFERENCES bulk_batches(id) ON DELETE CASCADE
);
"""

ALL_SCHEMAS = [
    CREATE_PROJECTS_TABLE,
    CREATE_SCENES_TABLE,
    CREATE_JOBS_TABLE,
    CREATE_MEDIA_TABLE,
    CREATE_TEMPLATES_TABLE,
    CREATE_CUSTOM_VOICES_TABLE,
    CREATE_BULK_BATCHES_TABLE,
    CREATE_BULK_BATCH_ITEMS_TABLE
]
