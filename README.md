# Orvexa (stage 1)

## Prerequisites (PowerShell)
    python --version   # 3.10 or newer
    node --version     # 22.12 or newer
    git --version

## Backend (terminal 1, from the orvexa folder)
    cd backend
    python -m venv .venv
    .\.venv\Scripts\Activate.ps1
    pip install -r requirements.txt
    Copy-Item .env.example .env
    python -c "import secrets; print(secrets.token_hex(32))"
    notepad .env      # paste the value after SECRET_KEY=
    alembic upgrade head
    uvicorn app.main:app --reload --env-file .env

API docs: http://localhost:8000/docs (call POST /auth/login there to get the session cookie).

## Frontend (terminal 2)
    cd frontend
    npm ci
    npm run dev

Open http://localhost:5173

## Tests
    cd backend
    python -m pytest

## Environment variables (backend/.env)
| Name | Purpose |
|---|---|
| SECRET_KEY | Signs session tokens; 32+ characters |
| DATABASE_URL | SQLite by default, or PostgreSQL |
| FRONTEND_ORIGIN | Allowed CORS origin |
| COOKIE_SECURE | true when served over HTTPS |

For PostgreSQL, create a database named orvexa, set DATABASE_URL, then run `alembic upgrade head`.

## API routes
- POST /auth/register, /auth/login, /auth/logout; GET /auth/me
- GET, POST /tasks; GET, PATCH, DELETE /tasks/{id}

## Common fixes
- Activate.ps1 is blocked: `Set-ExecutionPolicy -Scope Process RemoteSigned`
- "Set SECRET_KEY" error: check backend/.env
- "Cannot reach the server" or "Request failed": start the backend on port 8000
- "no such table": run `alembic upgrade head` in backend

## How it works
React calls /api; Vite forwards to FastAPI. Login stores a signed token in an HttpOnly cookie.
Every task query filters by the logged-in user, never by an ID sent from the browser.
The projects table exists, but has no API or screen yet.

## Not built yet
Projects, dashboard, filters and sorting, Kanban, calendar, analytics, login rate limiting, deployment guide.

## Git
    git init
    git add .
    git commit -m "Orvexa stage 1"
