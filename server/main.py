from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional, Dict
import uvicorn
import json
import os

app = FastAPI(
    title="AuraPaper Apple API Engine",
    description="High-fidelity central API database server supporting persistent JSON wallpapers, custom deletions, and profile syncs.",
    version="1.2.0"
)

# Enable CORS for frontend clients
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Path to local JSON Database ---
DB_FILE = os.path.join(os.path.dirname(__file__), "wallpapers.json")

# --- Pydantic Data Models ---
class UserProfile(BaseModel):
    name: str = Field(..., example="Sujoy Garai")
    email: str = Field(..., example="sujoy@example.com")
    photoURL: Optional[str] = Field(None, example="https://lh3.googleusercontent.com/...")
    premium: bool = Field(default=False)

class Wallpaper(BaseModel):
    id: str = Field(..., example="minimalist-mountain")
    name: str = Field(..., example="Minimalist Mountain Dusk")
    category: str = Field(..., example="Minimalist")
    url: str = Field(..., example="https://images.unsplash.com/...")
    photographer: str = Field(..., example="John Doe")
    premium: bool = Field(default=False)

class SyncRequest(BaseModel):
    user: UserProfile
    activeWallpaperId: str
    activeWallpaperUrl: str
    optics: Dict[str, int] = Field(default={"blur": 10, "dim": 30})
    theme: str = Field(default="neon")

# --- Default Preset Wallpapers (If JSON file doesn't exist yet) ---
DEFAULT_WALLPAPERS = [
    {
        "id": "cyberpunk-city",
        "name": "Cyber Neon Grid",
        "category": "Cyberpunk",
        "url": "https://images.unsplash.com/photo-1578894381163-e72c17f2d45f?auto=format&fit=crop&w=1200&q=80",
        "photographer": "Kamil S.",
        "premium": False
    },
    {
        "id": "minimal-mountain",
        "name": "Minimalist Mountain Dusk",
        "category": "Minimalist",
        "url": "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
        "photographer": "Daniel L.",
        "premium": False
    },
    {
        "id": "abstract-wave",
        "name": "Abstract Silk Flow",
        "category": "Abstract",
        "url": "https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1200&q=80",
        "photographer": "Ilya P.",
        "premium": True
    },
    {
        "id": "cosmic-nebula",
        "name": "Celestial Orion Nebula",
        "category": "Space",
        "url": "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1200&q=80",
        "photographer": "NASA Space",
        "premium": True
    },
    {
        "id": "zen-garden",
        "name": "Zen Bonsai Sanctuary",
        "category": "Nature",
        "url": "https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=1200&q=80",
        "photographer": "Veeterzy",
        "premium": False
    },
    {
        "id": "rainy-cafe",
        "name": "Rainy Kyoto Street Glow",
        "category": "Nature",
        "url": "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=80",
        "photographer": "Sora S.",
        "premium": True
    }
]

# --- Database Load & Save Controllers ---
def load_wallpapers() -> List[Wallpaper]:
    if not os.path.exists(DB_FILE):
        # Create and write defaults
        with open(DB_FILE, "w") as f:
            json.dump(DEFAULT_WALLPAPERS, f, indent=4)
        return [Wallpaper(**w) for w in DEFAULT_WALLPAPERS]
    
    try:
        with open(DB_FILE, "r") as f:
            data = json.load(f)
            return [Wallpaper(**w) for w in data]
    except Exception as e:
        print(f"Error loading JSON db: {e}. Restoring defaults.")
        return [Wallpaper(**w) for w in DEFAULT_WALLPAPERS]

def save_wallpapers(wallpapers: List[Wallpaper]):
    try:
        data = [w.dict() for w in wallpapers]
        with open(DB_FILE, "w") as f:
            json.dump(data, f, indent=4)
    except Exception as e:
        print(f"Error saving to JSON db: {e}")

# In-Memory sync table for active sessions
user_sync_db: Dict[str, Dict] = {}

# --- API Endpoints ---

@app.get("/", tags=["System"])
def root():
    return {
        "status": "Online",
        "message": "Welcome to AuraPaper Central Apple-Engine REST API",
        "version": "1.2.0",
        "database_file": DB_FILE,
        "docs_url": "/docs"
    }

@app.get("/api/wallpapers", response_model=List[Wallpaper], tags=["Wallpapers"])
def get_all_wallpapers():
    """Retrieve all wallpapers currently registered in the persistent database catalog."""
    return load_wallpapers()

@app.post("/api/wallpapers", response_model=Wallpaper, status_code=status.HTTP_201_CREATED, tags=["Wallpapers"])
def add_custom_wallpaper(wallpaper: Wallpaper):
    """
    [Admin / Owner] Register and upload a new wallpaper card entry.
    Saves automatically to wallpapers.json to persist across restarts.
    """
    wallpapers = load_wallpapers()
    
    # Check duplicate
    for w in wallpapers:
        if w.id == wallpaper.id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Wallpaper with this ID already exists."
            )
            
    wallpapers.append(wallpaper)
    save_wallpapers(wallpapers)
    return wallpaper

@app.delete("/api/wallpapers/{wallpaper_id}", status_code=status.HTTP_200_OK, tags=["Wallpapers"])
def delete_wallpaper(wallpaper_id: str):
    """
    [Admin / Owner] Delete and remove a wallpaper card entry from the catalog database.
    Deletes automatically from wallpapers.json file.
    """
    wallpapers = load_wallpapers()
    target_idx = -1
    
    for idx, w in enumerate(wallpapers):
        if w.id == wallpaper_id:
            target_idx = idx
            break
            
    if target_idx == -1:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Wallpaper with ID '{wallpaper_id}' not found in database."
        )
        
    removed = wallpapers.pop(target_idx)
    save_wallpapers(wallpapers)
    
    return {
        "status": "Success",
        "message": f"Wallpaper '{removed.name}' (ID: {wallpaper_id}) successfully removed from catalog."
    }

@app.post("/api/user/sync", tags=["User Sync"])
def sync_user_settings(request: SyncRequest):
    """Synchronize Firebase user settings and wallpaper configurations."""
    email = request.user.email.lower()
    user_sync_db[email] = {
        "user": request.user.dict(),
        "activeWallpaperId": request.activeWallpaperId,
        "activeWallpaperUrl": request.activeWallpaperUrl,
        "optics": request.optics,
        "theme": request.theme
    }
    return {
        "status": "Success",
        "synced_email": email
    }

@app.get("/api/user/{email}/settings", tags=["User Sync"])
def get_synced_settings(email: str):
    """Retrieve database-saved layout settings for a user email."""
    email = email.lower()
    if email not in user_sync_db:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No settings found for email: {email}"
        )
    return user_sync_db[email]

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
