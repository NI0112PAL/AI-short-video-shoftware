from fastapi import APIRouter, HTTPException, Path
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import List
from pathlib import Path as FilePath
from backend.models.project import ProjectCreate, ProjectUpdate, ProjectResponse
from backend.models.scene import SceneCreate, SceneUpdate, SceneResponse
from backend.services.project_service import ProjectService
from backend.config import OUTPUT_DIR

router = APIRouter(prefix="/api", tags=["Projects & Scenes"])

class ReorderRequest(BaseModel):
    scene_ids: List[str]

@router.post("/projects", response_model=ProjectResponse)
def create_project(data: ProjectCreate):
    return ProjectService.create_project(data)

@router.get("/projects")
def list_projects():
    return ProjectService.list_projects()

@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str):
    p = ProjectService.get_project(project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    return p

@router.patch("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, data: ProjectUpdate):
    p = ProjectService.update_project(project_id, data)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    return p

@router.delete("/projects/{project_id}")
def delete_project(project_id: str):
    success = ProjectService.delete_project(project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"success": True, "message": "Project deleted"}

# --- Scene Endpoints ---

@router.post("/projects/{project_id}/scenes", response_model=SceneResponse)
def create_scene(project_id: str, data: SceneCreate):
    p = ProjectService.get_project(project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    return ProjectService.create_scene(project_id, data)

@router.get("/projects/{project_id}/scenes", response_model=List[SceneResponse])
def list_scenes(project_id: str):
    p = ProjectService.get_project(project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    return ProjectService.list_scenes(project_id)

@router.post("/projects/{project_id}/scenes/reorder", response_model=List[SceneResponse])
def reorder_scenes(project_id: str, data: ReorderRequest):
    p = ProjectService.get_project(project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    return ProjectService.reorder_scenes(project_id, data.scene_ids)

@router.patch("/scenes/{scene_id}", response_model=SceneResponse)
def update_scene(scene_id: str, data: SceneUpdate):
    s = ProjectService.update_scene(scene_id, data)
    if not s:
        raise HTTPException(status_code=404, detail="Scene not found")
    return s

@router.delete("/scenes/{scene_id}")
def delete_scene(scene_id: str):
    success = ProjectService.delete_scene(scene_id)
    if not success:
        raise HTTPException(status_code=404, detail="Scene not found")
    return {"success": True, "message": "Scene deleted"}

@router.get("/projects/{project_id}/subtitles")
def get_project_subtitles(project_id: str):
    """Returns the exportable SRT subtitle file for this project."""
    p = ProjectService.get_project(project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")

    candidates = list(OUTPUT_DIR.glob(f"{project_id}_*.srt"))
    if not candidates:
        raise HTTPException(status_code=404, detail="Subtitles not found. Please render the project first.")

    latest_srt = max(candidates, key=lambda f: f.stat().st_mtime)
    return FileResponse(
        str(latest_srt),
        media_type="application/x-subrip",
        filename=f"{p.title.replace(' ', '_')}.srt",
        headers={"Content-Disposition": f'attachment; filename="{p.title.replace(" ", "_")}.srt"'}
    )
