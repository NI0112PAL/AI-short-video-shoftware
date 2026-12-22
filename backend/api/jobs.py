from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from pathlib import Path
from backend.models.job import JobResponse
from backend.services.job_service import JobService
from backend.services.generation_service import GenerationService
from backend.services.project_service import ProjectService
from backend.config import OUTPUT_DIR

router = APIRouter(prefix="/api", tags=["Rendering & Jobs"])

@router.post("/projects/{project_id}/render", response_model=JobResponse)
def trigger_render(project_id: str):
    """Enqueues video composition job for the specified project."""
    try:
        job = GenerationService.start_render_pipeline(project_id)
        return job
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to start render: {str(e)}")

@router.get("/jobs/{job_id}", response_model=JobResponse)
def get_job_status(job_id: str):
    job = JobService.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@router.get("/jobs", response_model=list[JobResponse])
def list_jobs():
    return JobService.list_recent_jobs(limit=20)

@router.get("/projects/{project_id}/output")
def get_project_output(project_id: str, download: bool = False):
    """Returns the latest rendered MP4 video file for a project."""
    p = ProjectService.get_project(project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")

    # Find matching output files
    candidates = list(OUTPUT_DIR.glob(f"{project_id}_*.mp4"))
    if not candidates:
        raise HTTPException(status_code=404, detail="No rendered video output found for this project.")

    # Get newest file
    latest_file = max(candidates, key=lambda f: f.stat().st_mtime)

    filename = f"{p.title.replace(' ', '_')}.mp4"
    headers = {}
    if download:
        headers["Content-Disposition"] = f'attachment; filename="{filename}"'

    return FileResponse(
        str(latest_file),
        media_type="video/mp4",
        filename=filename if download else None,
        headers=headers
    )
