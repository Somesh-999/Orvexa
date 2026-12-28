import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from . import auth, tasks

app = FastAPI(title="Orvexa API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Content-Type"],
)
for router in (auth.router, tasks.router):
    app.include_router(router)                 # local
    app.include_router(router, prefix="/api")  # Vercel
