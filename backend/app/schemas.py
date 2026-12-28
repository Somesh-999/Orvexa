from datetime import date, datetime
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints

Status = Literal["backlog", "todo", "in_progress", "completed"]
Priority = Literal["low", "medium", "high", "urgent"]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]


class Login(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class Register(Login):
    name: Name


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: str


class TaskCreate(BaseModel):
    title: Title
    description: str = Field("", max_length=5000)
    status: Status = "todo"
    priority: Priority = "medium"
    due_date: date | None = None


class TaskUpdate(BaseModel):
    title: Title = None
    description: str = Field(None, max_length=5000)
    status: Status = None
    priority: Priority = None
    due_date: date | None = None


class TaskOut(TaskCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime
    updated_at: datetime
    completed_at: datetime | None
