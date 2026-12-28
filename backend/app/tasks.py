from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from .auth import current_user
from .database import get_db
from .models import Task, User, now
from .schemas import TaskCreate, TaskOut, TaskUpdate

router = APIRouter(prefix="/tasks", tags=["tasks"])


def owned_task(task_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    task = db.scalar(select(Task).where(Task.id == task_id, Task.owner_id == user.id))
    if not task:  # 404 also hides whether someone else's task exists
        raise HTTPException(404, "Task not found")
    return task


@router.get("", response_model=list[TaskOut])
def list_tasks(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return db.scalars(select(Task).where(Task.owner_id == user.id).order_by(Task.id.desc())).all()


@router.post("", response_model=TaskOut, status_code=201)
def create_task(data: TaskCreate, user: User = Depends(current_user), db: Session = Depends(get_db)):
    task = Task(**data.model_dump(), owner_id=user.id)
    if task.status == "completed":
        task.completed_at = now()
    db.add(task)
    db.commit()
    return task


@router.get("/{task_id}", response_model=TaskOut)
def get_task(task: Task = Depends(owned_task)):
    return task


@router.patch("/{task_id}", response_model=TaskOut)
def update_task(data: TaskUpdate, task: Task = Depends(owned_task), db: Session = Depends(get_db)):
    changes = data.model_dump(exclude_unset=True)
    if "status" in changes and changes["status"] != task.status:
        task.completed_at = now() if changes["status"] == "completed" else None
    for key, value in changes.items():
        setattr(task, key, value)
    db.commit()
    return task


@router.delete("/{task_id}", status_code=204)
def delete_task(task: Task = Depends(owned_task), db: Session = Depends(get_db)):
    db.delete(task)
    db.commit()
