import pytest
from backend.models.project import ProjectCreate, ProjectUpdate
from backend.models.scene import SceneCreate, SceneUpdate
from backend.services.project_service import ProjectService

def test_project_crud():
    # 1. Create project
    p_data = ProjectCreate(
        title="Test Sci-Fi Short",
        topic="Artificial Intelligence in 2050",
        language="en",
        duration=20,
        aspect_ratio="9:16",
        resolution="720x1280",
        style="Cinematic"
    )
    project = ProjectService.create_project(p_data)
    assert project is not None
    assert project.id is not None
    assert project.title == "Test Sci-Fi Short"
    assert project.duration == 20

    # 2. Add scenes
    s1 = ProjectService.create_scene(
        project_id=project.id,
        data=SceneCreate(
            scene_number=1,
            duration_seconds=10.0,
            dialogue="Imagine a world where intelligence is everywhere.",
            visual_prompt="Neon cybernetic city at night"
        )
    )
    s2 = ProjectService.create_scene(
        project_id=project.id,
        data=SceneCreate(
            scene_number=2,
            duration_seconds=10.0,
            dialogue="It is no longer science fiction. It is reality.",
            visual_prompt="Futuristic laboratory with glowing quantum cores"
        )
    )
    assert s1.scene_number == 1
    assert s2.scene_number == 2

    # 3. List scenes
    scenes = ProjectService.list_scenes(project.id)
    assert len(scenes) == 2
    assert scenes[0].dialogue == "Imagine a world where intelligence is everywhere."

    # 4. Update scene
    updated_s1 = ProjectService.update_scene(
        scene_id=s1.id,
        data=SceneUpdate(dialogue="Updated futuristic narration.")
    )
    assert updated_s1.dialogue == "Updated futuristic narration."

    # 5. Update project
    updated_p = ProjectService.update_project(
        project_id=project.id,
        data=ProjectUpdate(title="Test Sci-Fi Short (Updated)")
    )
    assert updated_p.title == "Test Sci-Fi Short (Updated)"

    # 6. Delete project
    deleted = ProjectService.delete_project(project.id)
    assert deleted is True
    assert ProjectService.get_project(project.id) is None
    assert len(ProjectService.list_scenes(project.id)) == 0
