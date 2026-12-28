import os
from datetime import timedelta
import jwt
from fastapi import APIRouter, Cookie, Depends, HTTPException, Response
from pwdlib import PasswordHash
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from .database import get_db
from .models import User, now
from .schemas import Login, Register, UserOut

SECRET_KEY = os.getenv("SECRET_KEY", "")
if len(SECRET_KEY) < 32:
    raise RuntimeError("Set SECRET_KEY (32+ characters) in backend/.env")

hasher = PasswordHash.recommended()
router = APIRouter(prefix="/auth", tags=["auth"])


def start_session(response: Response, user: User):
    token = jwt.encode(
        {"sub": str(user.id), "exp": now() + timedelta(hours=8)}, SECRET_KEY, algorithm="HS256"
    )
    # HttpOnly: JavaScript cannot read the token.
    response.set_cookie(
        "session", token, max_age=8 * 3600, httponly=True, samesite="lax",
        secure=os.getenv("COOKIE_SECURE", "false") == "true",
    )


def current_user(session: str | None = Cookie(None), db: Session = Depends(get_db)) -> User:
    try:
        user_id = int(jwt.decode(session or "", SECRET_KEY, algorithms=["HS256"])["sub"])
    except (jwt.InvalidTokenError, KeyError, ValueError):
        raise HTTPException(401, "Please log in again")
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(401, "Please log in again")
    return user


@router.post("/register", response_model=UserOut, status_code=201)
def register(data: Register, response: Response, db: Session = Depends(get_db)):
    user = User(name=data.name, email=data.email.lower(), password_hash=hasher.hash(data.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        raise HTTPException(409, "That email is already registered")
    start_session(response, user)
    return user


@router.post("/login", response_model=UserOut)
def login(data: Login, response: Response, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == data.email.lower()))
    if not user or not hasher.verify(data.password, user.password_hash):
        raise HTTPException(401, "Email or password is incorrect")
    start_session(response, user)
    return user


@router.post("/logout", status_code=204)
def logout(response: Response):
    response.delete_cookie("session")


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(current_user)):
    return user
