from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from passlib.context import CryptContext
from pydantic import BaseModel
import models
from database import SessionLocal

router = APIRouter()

# Setup password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Schema for incoming data (React sends this)
class UserAuth(BaseModel):
    username: str
    password: str

# Database Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# --- REGISTRATION ---
@router.post("/register")
def register_user(user_data: UserAuth, db: Session = Depends(get_db)):
    existing_user = db.query(models.User).filter(models.User.username == user_data.username).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already taken")

    hashed_pwd = pwd_context.hash(user_data.password)
    new_user = models.User(username=user_data.username, hashed_password=hashed_pwd)
    db.add(new_user)
    db.commit()
    return {"message": "User created successfully"}

# --- LOGIN ---
@router.post("/login")
def login(user_data: UserAuth, db: Session = Depends(get_db)):
    # 1. Look for user in SQLite
    user = db.query(models.User).filter(models.User.username == user_data.username).first()
    
    # 2. Check if user exists and if password is correct
    if not user or not pwd_context.verify(user_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    
    # 3. If everything is fine, return success
    return {
        "message": "Login successful", 
        "user": user.username
    }