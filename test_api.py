import os

os.environ["SECRET_KEY"] = "test-only-secret-key-that-is-long-enough"
os.environ["DATABASE_URL"] = "sqlite:///./test.db"

from fastapi.testclient import TestClient
from app.database import Base, engine
from app.main import app


def signup(email):
    client = TestClient(app)
    body = {"name": "Test", "email": email, "password": "password123"}
    assert client.post("/auth/register", json=body).status_code == 201
    return client


def test_workflow_and_ownership():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    alice, bob = signup("alice@example.com"), signup("bob@example.com")

    task = alice.post("/tasks", json={"title": "Write README"}).json()
    url = f"/tasks/{task['id']}"
    assert bob.get("/tasks").json() == []
    assert bob.get(url).status_code == 404
    assert bob.patch(url, json={"title": "Stolen"}).status_code == 404
    assert bob.delete(url).status_code == 404

    assert alice.patch(url, json={"status": "completed"}).json()["completed_at"]
    assert alice.patch(url, json={"status": "todo"}).json()["completed_at"] is None
    assert alice.patch(url, json={"title": None}).status_code == 422
    assert alice.delete(url).status_code == 204

    alice.post("/auth/logout")
    assert alice.get("/tasks").status_code == 401
    login = {"email": "alice@example.com", "password": "wrong-password"}
    assert alice.post("/auth/login", json=login).status_code == 401
