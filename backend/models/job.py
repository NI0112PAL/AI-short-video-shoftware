from pydantic import BaseModel
from typing import Optional

class JobCreate(BaseModel):
    project_id: str
    job_type: str = "render"

class JobResponse(BaseModel):
    id: str
    project_id: Optional[str]
    job_type: str
    status: str  # queued, running, completed, failed
    progress: int  # 0 to 100
    message: str
    output_path: Optional[str] = ""
    error_details: Optional[str] = ""
    created_at: str
    updated_at: str
