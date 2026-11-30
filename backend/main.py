"""
VitaVerse - Local Python API Backend
=====================================
Project: VitaVerse — AI-Driven Personalized Virtual Reality for Comfort and Distraction in Palliative Care
Phase: Phase 2 — Dual-Screen Clinician Console + SHAP Explainability + 7 Panorama Environments

FastAPI service providing real-time comfort classification, SHAP explanations,
and dual-screen browser control for the Unity VR client.
"""

import os
import json
from datetime import datetime
from typing import Dict, List, Optional, Any
from contextlib import asynccontextmanager
import re
import shutil

from fastapi import FastAPI, HTTPException, Request, status, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator
import pandas as pd
import joblib

try:
    import shap
    SHAP_AVAILABLE = True
except ImportError:
    SHAP_AVAILABLE = False

# ── Paths ──────────────────────────────────────────────────────────────────
BASE_DIR      = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH    = os.path.join(BASE_DIR, "ml", "comfort_model.joblib")
METADATA_PATH = os.path.join(BASE_DIR, "ml", "model_metadata.json")
STATIC_DIR    = os.path.join(BASE_DIR, "backend", "static")
UPLOADS_DIR   = os.path.join(STATIC_DIR, "uploads")
FRONTEND_DIST = os.path.join(BASE_DIR, "frontend", "dist")
FRONTEND_ASSETS = os.path.join(FRONTEND_DIST, "assets")
UNITY_PANORAMA_DIR = os.path.join(BASE_DIR, "unity", "VitaVerseVR", "Assets", "Panoramas")
UNITY_MEMORY_AUDIO_DIR = os.path.join(BASE_DIR, "unity", "VitaVerseVR", "Assets", "Resources", "Audio", "MemoryAudio")

os.makedirs(UPLOADS_DIR, exist_ok=True)
os.makedirs(UNITY_MEMORY_AUDIO_DIR, exist_ok=True)

# ── All 7 panorama environments ────────────────────────────────────────────
ALL_ENVIRONMENTS = {
    "Pool": {
        "comfort_class": "calm",
        "file": "pool_360.jpg",
        "display_name": "Tranquil Pool",
        "description": "Crystal azure waters, bright daylight. Deep parasympathetic relaxation.",
        "emoji": "🏊"
    },
    "Beach": {
        "comfort_class": "adjust",
        "file": "beach_360.jpg",
        "display_name": "Umhlanga Beach Sunrise",
        "description": "Golden sunrise coastal panorama. Gentle sensory recalibration.",
        "emoji": "🏖️"
    },
    "Home": {
        "comfort_class": "support",
        "file": "home_360.jpg",
        "display_name": "Kerala Heritage Home",
        "description": "Warm teakwood architecture, tranquil courtyard. Low-stimulation refuge.",
        "emoji": "🏠"
    },
    "BlueLagoon": {
        "comfort_class": "calm",
        "file": "blue_lagoon_4k.exr",
        "display_name": "Blue Lagoon",
        "description": "Serene tropical lagoon. Crystal water and soft light for deep relaxation.",
        "emoji": "🌊"
    },
    "MistyPines": {
        "comfort_class": "support",
        "file": "misty_pines_4k.exr",
        "display_name": "Misty Pine Forest",
        "description": "Quiet misty woodland. Grounding natural refuge for elevated stress.",
        "emoji": "🌲"
    },
    "NightSky": {
        "comfort_class": "adjust",
        "file": "rogland_clear_night_4k.exr",
        "display_name": "Rogaland Night Sky",
        "description": "Vast starfield over Norwegian landscape. Awe-inducing open expanse.",
        "emoji": "🌌"
    },
    "SunsetFire": {
        "comfort_class": "adjust",
        "file": "the_sky_is_on_fire_4k.exr",
        "display_name": "Sky on Fire Sunset",
        "description": "Dramatic fiery horizon. Warm stimulating transition environment.",
        "emoji": "🔥"
    }
}

# ── Backwards-compatible scene map (keeps all existing tests passing) ──────
CLASS_TO_SCENE_MAP = {
    "calm":    "Pool",
    "adjust":  "Beach",
    "support": "Home"
}

SCENE_DESCRIPTIONS = {k: v["description"] for k, v in ALL_ENVIRONMENTS.items()}

# ── Live sync state — polled by Unity VR client ────────────────────────────
active_environment_state: Dict[str, Any] = {
    "scene_name":          "Pool",
    "comfort_class":       "calm",
    "scene_file":          "pool_360.jpg",
    "display_name":        "Tranquil Pool",
    "photo_url":           "http://127.0.0.1:8000/static/pool_360.jpg",
    "confidence":          0.98,
    "shap_explanation":    {"spo2": 0.0, "hr": 0.0, "hrv": 0.0},
    "memory_audio_active": False,
    "memory_audio_url":    "",
    "memory_audio_title":  "",
    "timestamp":           datetime.now().isoformat()
}

# ── Memory Audio Therapy State ─────────────────────────────────────────────
memory_audio_state: Dict[str, Any] = {
    "active":    False,
    "filename":  "",
    "title":     "",
    "audio_url": ""
}

# ── Session log (last 20 predictions) ─────────────────────────────────────
session_log: List[Dict[str, Any]] = []

# ── In-memory app state ────────────────────────────────────────────────────
app_state = {"model": None, "metadata": None, "is_ready": False, "startup_time": None}


def load_model_and_metadata():
    if app_state["model"] is not None and app_state["metadata"] is not None:
        return
    app_state["startup_time"] = datetime.now().isoformat()
    if os.path.exists(MODEL_PATH):
        try:
            app_state["model"] = joblib.load(MODEL_PATH)
            print(f"[Backend] Loaded trained ML model from: {MODEL_PATH}")
        except Exception as e:
            print(f"[Backend ERROR] Failed to load model: {e}")
    else:
        print(f"[Backend WARNING] Model not found at: {MODEL_PATH}")
    if os.path.exists(METADATA_PATH):
        try:
            with open(METADATA_PATH, "r", encoding="utf-8") as f:
                app_state["metadata"] = json.load(f)
            print(f"[Backend] Loaded model metadata from: {METADATA_PATH}")
        except Exception as e:
            print(f"[Backend WARNING] Failed to read metadata: {e}")
    app_state["is_ready"] = (app_state["model"] is not None)


load_model_and_metadata()


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("[Backend] Initializing VitaVerse Phase 2 API...")
    load_model_and_metadata()
    yield
    print("[Backend] Shutting down VitaVerse API...")


app = FastAPI(
    title="VitaVerse Local API",
    description="Phase 2 — Dual-Screen Clinician Console + SHAP Explainability",
    version="2.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve static files and uploads over local HTTP
if os.path.isdir(STATIC_DIR):
    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
if os.path.isdir(FRONTEND_ASSETS):
    app.mount("/assets", StaticFiles(directory=FRONTEND_ASSETS), name="react_assets")

# ── Schemas ────────────────────────────────────────────────────────────────

class PatientInput(BaseModel):
    spo2: float = Field(..., description="SpO2 (%): 70–100", examples=[98.0])
    hr:   float = Field(..., description="Heart rate (bpm): 30–220", examples=[72.0])
    hrv:  float = Field(..., description="HRV (ms): 1–250", examples=[65.0])

    @field_validator("spo2")
    @classmethod
    def validate_spo2(cls, v):
        if not (70.0 <= v <= 100.0):
            raise ValueError(f"SpO2 ({v}%) out of bounds [70, 100].")
        return round(float(v), 2)

    @field_validator("hr")
    @classmethod
    def validate_hr(cls, v):
        if not (30.0 <= v <= 220.0):
            raise ValueError(f"HR ({v} bpm) out of bounds [30, 220].")
        return round(float(v), 2)

    @field_validator("hrv")
    @classmethod
    def validate_hrv(cls, v):
        if not (1.0 <= v <= 250.0):
            raise ValueError(f"HRV ({v} ms) out of bounds [1, 250].")
        return round(float(v), 2)


class PredictionResponse(BaseModel):
    comfort_class:     str
    scene:             str
    scene_description: str
    confidence:        float
    probabilities:     Dict[str, float]
    shap_explanation:  Optional[Dict[str, float]] = None
    all_scenes_for_class: List[str] = []
    demo_only:         bool = True
    message:           str
    safety_advisory:   Optional[str] = None
    timestamp:         str


class SetActiveEnvironmentPayload(BaseModel):
    scene_name:    str
    comfort_class: str
    scene_file:    Optional[str] = None
    photo_url:     Optional[str] = None
    display_name:  Optional[str] = None
    confidence:    Optional[float] = 1.0


class MemoryAudioTogglePayload(BaseModel):
    active: bool


# ── Endpoints ──────────────────────────────────────────────────────────────

@app.get("/", summary="API Root & Status")
async def root(request: Request):
    accept = request.headers.get("accept", "")
    if "text/html" in accept and "*/*" not in accept:
        dist_index = os.path.join(FRONTEND_DIST, "index.html")
        if os.path.isfile(dist_index):
            return FileResponse(dist_index)
    return {
        "project":  "VitaVerse — AI-Driven Personalized VR for Comfort in Palliative Care",
        "phase":    "Phase 2: Dual-Screen Clinician Console + SHAP Explainability",
        "status":   "online",
        "model_loaded": app_state["model"] is not None,
        "shap_available": SHAP_AVAILABLE,
        "environments": len(ALL_ENVIRONMENTS),
        "docs_url":  "/docs",
        "demo_dashboard_url": "/demo",
        "endpoints": {
            "health":   "/health",
            "predict":  "/predict (POST)",
            "scenarios": "/scenarios (GET)",
            "metadata": "/metadata (GET)",
            "environments": "/environments (GET)",
            "active_environment": "/active-environment (GET/POST)",
            "session_log": "/session-log (GET)"
        },
        "disclaimer": "Academic research prototype. Synthetic demonstration model only."
    }


@app.get("/health", summary="Readiness Check")
async def health_check():
    if not app_state["is_ready"]:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model not loaded. Run train_model.py first."
        )
    return {
        "status": "healthy",
        "model_loaded": True,
        "model_type": "RandomForestClassifier",
        "features": ["spo2", "hr", "hrv"],
        "classes": list(CLASS_TO_SCENE_MAP.keys()),
        "shap_available": SHAP_AVAILABLE,
        "startup_time": app_state["startup_time"]
    }


@app.get("/metadata", summary="Model Training Metadata")
async def get_metadata():
    if app_state["metadata"] is None:
        raise HTTPException(status_code=404, detail="Metadata not found. Run train_model.py first.")
    return app_state["metadata"]


@app.get("/environments", summary="All 7 Panorama Environments")
async def get_environments():
    return {"environments": ALL_ENVIRONMENTS, "count": len(ALL_ENVIRONMENTS)}


@app.get("/scenarios", summary="Simulated Demonstration Scenarios")
async def get_scenarios():
    return {
        "disclaimer": "Simulated demonstration scenarios. Not actual patient records.",
        "scenarios": [
            {
                "id": "scenario_calm",
                "title": "Scenario 1: Stable & Relaxed",
                "spo2": 98.0, "hr": 68.0, "hrv": 75.0,
                "expected_class": "calm",
                "expected_scene": "Pool",
                "notes": "Optimal SpO2, relaxed resting HR, high HRV. Mapped to Tranquil Pool."
            },
            {
                "id": "scenario_adjust",
                "title": "Scenario 2: Mild Physiological Fluctuation",
                "spo2": 94.5, "hr": 88.0, "hrv": 38.0,
                "expected_class": "adjust",
                "expected_scene": "Beach",
                "notes": "Mild autonomic arousal. Mapped to Umhlanga Beach Sunrise."
            },
            {
                "id": "scenario_support",
                "title": "Scenario 3: Elevated Stress / Sensory Support Needed",
                "spo2": 91.0, "hr": 112.0, "hrv": 19.0,
                "expected_class": "support",
                "expected_scene": "Home",
                "notes": "Low HRV, elevated HR, borderline SpO2. Mapped to Kerala Heritage Home."
            }
        ]
    }


@app.get("/session-log", summary="Session Log")
async def get_session_log():
    return {"session_log": session_log, "count": len(session_log)}


@app.get("/active-environment", summary="Get Active Scene (polled by Unity VR)")
async def get_active_environment():
    return active_environment_state


@app.post("/active-environment", summary="Set Active Scene (called by browser console)")
async def set_active_environment(payload: SetActiveEnvironmentPayload):
    env_info = ALL_ENVIRONMENTS.get(payload.scene_name, {})
    file_name = payload.scene_file or env_info.get("file", "pool_360.jpg")
    active_environment_state["scene_name"]    = payload.scene_name
    active_environment_state["comfort_class"] = payload.comfort_class
    active_environment_state["scene_file"]    = file_name
    active_environment_state["display_name"]  = payload.display_name or env_info.get("display_name", payload.scene_name)
    active_environment_state["photo_url"]     = payload.photo_url or f"http://127.0.0.1:8000/static/uploads/{file_name}"
    active_environment_state["confidence"]    = payload.confidence or 1.0
    active_environment_state["timestamp"]     = datetime.now().isoformat()
    return active_environment_state


@app.post("/upload-panorama", summary="Upload Custom 360° Photo for Unity VR")
async def upload_panorama(
    file: UploadFile = File(...),
    comfort_class: str = Form("calm"),
    title: Optional[str] = Form(None)
):
    """
    Clinician/User uploads an equirectangular 360° photo (.jpg, .jpeg, .png, .exr).
    Saves it locally, mirrors to Unity Assets/Panoramas folder, and syncs immediately to Unity VR.
    """
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".jpg", ".jpeg", ".png", ".exr"]:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported format '{ext}'. Please upload an equirectangular 360° file (.jpg, .jpeg, .png, or .exr)."
        )

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    safe_name = re.sub(r'[^a-zA-Z0-9_\.-]', '_', file.filename)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    clean_filename = f"custom_{timestamp}_{safe_name}"

    # 1. Save to backend static uploads
    upload_path = os.path.join(UPLOADS_DIR, clean_filename)
    with open(upload_path, "wb") as f:
        f.write(content)

    # 2. Mirror into Unity Assets/Panoramas directory if present
    if os.path.isdir(UNITY_PANORAMA_DIR):
        unity_path = os.path.join(UNITY_PANORAMA_DIR, clean_filename)
        try:
            with open(unity_path, "wb") as f:
                f.write(content)
            print(f"[Upload] Mirrored custom photo to Unity Assets: {unity_path}")
        except Exception as e:
            print(f"[Upload Warning] Failed to copy to Unity folder: {e}")

    display_title = title.strip() if title and title.strip() else f"Custom: {file.filename}"
    photo_url = f"http://127.0.0.1:8000/static/uploads/{clean_filename}"

    # Register in dynamic ALL_ENVIRONMENTS
    ALL_ENVIRONMENTS[clean_filename] = {
        "comfort_class": comfort_class,
        "file": clean_filename,
        "display_name": display_title,
        "description": "Custom clinician/patient uploaded 360° personal therapeutic environment.",
        "emoji": "📷"
    }

    # Set active environment immediately
    active_environment_state["scene_name"]    = clean_filename
    active_environment_state["comfort_class"] = comfort_class
    active_environment_state["scene_file"]    = clean_filename
    active_environment_state["display_name"]  = display_title
    active_environment_state["photo_url"]     = photo_url
    active_environment_state["confidence"]    = 1.0
    active_environment_state["timestamp"]     = datetime.now().isoformat()

    return {
        "status": "success",
        "message": f"Custom 360° photo '{display_title}' uploaded and streaming to Unity VR.",
        "scene_name": clean_filename,
        "display_name": display_title,
        "comfort_class": comfort_class,
        "scene_file": clean_filename,
        "file": clean_filename,
        "photo_url": photo_url
    }


@app.delete("/custom-panorama/{filename}", summary="Delete Custom 360° Photo")
@app.post("/delete-panorama/{filename}", summary="Delete Custom 360° Photo")
async def delete_custom_panorama(filename: str):
    """
    Safely deletes a clinician/user uploaded custom 360° photo.
    Enforces safety check: only files starting with 'custom_' can be deleted.
    Removes the file from backend storage and Unity Assets, updates the registry,
    and resets Unity VR back to default Pool if the deleted scene was active.
    """
    clean_filename = os.path.basename(filename)
    if not clean_filename.startswith("custom_"):
        raise HTTPException(
            status_code=400,
            detail="Safety restriction: only custom uploaded panoramas (starting with 'custom_') can be deleted."
        )

    # 1. Remove from backend uploads folder
    upload_file_path = os.path.join(UPLOADS_DIR, clean_filename)
    if os.path.exists(upload_file_path):
        try:
            os.remove(upload_file_path)
        except Exception as e:
            print(f"[Delete Error] Backend file: {e}")

    # 2. Remove from Unity Assets/Panoramas folder
    if os.path.isdir(UNITY_PANORAMA_DIR):
        unity_file_path = os.path.join(UNITY_PANORAMA_DIR, clean_filename)
        unity_meta_path = os.path.join(UNITY_PANORAMA_DIR, f"{clean_filename}.meta")
        if os.path.exists(unity_file_path):
            try:
                os.remove(unity_file_path)
            except Exception as e:
                print(f"[Delete Error] Unity file: {e}")
        if os.path.exists(unity_meta_path):
            try:
                os.remove(unity_meta_path)
            except Exception:
                pass

    # 3. Remove from environment dictionary
    ALL_ENVIRONMENTS.pop(clean_filename, None)

    # 4. If this scene was currently active in VR, reset to default Pool
    reset_to_default = False
    if active_environment_state.get("scene_file") == clean_filename or active_environment_state.get("scene_name") == clean_filename:
        pool_info = ALL_ENVIRONMENTS.get("Pool", {})
        active_environment_state["scene_name"]    = "Pool"
        active_environment_state["comfort_class"] = "calm"
        active_environment_state["scene_file"]    = pool_info.get("file", "pool_360.jpg")
        active_environment_state["display_name"]  = pool_info.get("display_name", "Tranquil Pool")
        active_environment_state["photo_url"]     = "http://127.0.0.1:8000/static/pool_360.jpg"
        active_environment_state["confidence"]    = 0.98
        active_environment_state["timestamp"]     = datetime.now().isoformat()
        reset_to_default = True

    return {
        "status": "success",
        "message": f"Successfully deleted custom photo '{clean_filename}'.",
        "file": clean_filename,
        "reset_to_default": reset_to_default,
        "active_scene": active_environment_state["scene_name"]
    }


# ── Memory Audio Therapy Endpoints ─────────────────────────────────────────

@app.get("/memory-audio", summary="Get Memory Audio Therapy state")
async def get_memory_audio():
    return memory_audio_state


@app.post("/upload-memory-audio", summary="Upload Memory Audio Therapy track")
async def upload_memory_audio(
    file: UploadFile = File(...),
    title: Optional[str] = Form(None)
):
    """
    Clinician/User uploads a personal memory audio file (.mp3, .wav, .ogg, .m4a).
    Saves locally, mirrors into Unity Assets, and syncs to Unity VR to play across all scenarios.
    """
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".mp3", ".wav", ".ogg", ".m4a"]:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported audio format '{ext}'. Please upload an audio file (.mp3, .wav, .ogg, or .m4a)."
        )

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded audio file is empty.")

    safe_name = re.sub(r'[^a-zA-Z0-9_\.-]', '_', file.filename)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    clean_filename = f"memory_{timestamp}_{safe_name}"

    # 1. Save in backend static uploads
    upload_path = os.path.join(UPLOADS_DIR, clean_filename)
    with open(upload_path, "wb") as f:
        f.write(content)

    # 2. Mirror into Unity Assets
    if os.path.isdir(UNITY_MEMORY_AUDIO_DIR):
        unity_path = os.path.join(UNITY_MEMORY_AUDIO_DIR, clean_filename)
        try:
            with open(unity_path, "wb") as f:
                f.write(content)
            print(f"[Upload] Mirrored memory audio to Unity: {unity_path}")
        except Exception as e:
            print(f"[Upload Warning] Failed to mirror memory audio: {e}")

    display_title = title.strip() if title and title.strip() else file.filename
    audio_url = f"http://127.0.0.1:8000/static/uploads/{clean_filename}"

    memory_audio_state["active"]    = True
    memory_audio_state["filename"]  = clean_filename
    memory_audio_state["title"]     = display_title
    memory_audio_state["audio_url"] = audio_url

    active_environment_state["memory_audio_active"] = True
    active_environment_state["memory_audio_url"]    = audio_url
    active_environment_state["memory_audio_title"]  = display_title
    active_environment_state["timestamp"]           = datetime.now().isoformat()

    return {
        "status": "success",
        "message": f"Memory audio therapy track '{display_title}' uploaded and active.",
        "filename": clean_filename,
        "title": display_title,
        "audio_url": audio_url,
        "active": True
    }


@app.post("/memory-audio/toggle", summary="Toggle Memory Audio Therapy on/off")
async def toggle_memory_audio(payload: MemoryAudioTogglePayload):
    if not memory_audio_state.get("filename"):
        raise HTTPException(status_code=400, detail="No memory audio track has been uploaded.")

    memory_audio_state["active"] = payload.active
    active_environment_state["memory_audio_active"] = payload.active
    active_environment_state["timestamp"]           = datetime.now().isoformat()

    return {
        "status": "success",
        "active": memory_audio_state["active"],
        "title": memory_audio_state["title"]
    }


@app.delete("/memory-audio", summary="Delete Memory Audio Therapy track")
@app.post("/delete-memory-audio", summary="Delete Memory Audio Therapy track")
async def delete_memory_audio():
    clean_filename = memory_audio_state.get("filename", "")
    if clean_filename:
        # Remove from backend uploads
        upload_file_path = os.path.join(UPLOADS_DIR, clean_filename)
        if os.path.exists(upload_file_path):
            try:
                os.remove(upload_file_path)
            except Exception as e:
                print(f"[Delete Error] Backend audio file: {e}")

        # Remove from Unity Assets
        if os.path.isdir(UNITY_MEMORY_AUDIO_DIR):
            unity_file_path = os.path.join(UNITY_MEMORY_AUDIO_DIR, clean_filename)
            unity_meta_path = os.path.join(UNITY_MEMORY_AUDIO_DIR, f"{clean_filename}.meta")
            if os.path.exists(unity_file_path):
                try:
                    os.remove(unity_file_path)
                except Exception:
                    pass
            if os.path.exists(unity_meta_path):
                try:
                    os.remove(unity_meta_path)
                except Exception:
                    pass

    memory_audio_state["active"]    = False
    memory_audio_state["filename"]  = ""
    memory_audio_state["title"]     = ""
    memory_audio_state["audio_url"] = ""

    active_environment_state["memory_audio_active"] = False
    active_environment_state["memory_audio_url"]    = ""
    active_environment_state["memory_audio_title"]  = ""
    active_environment_state["timestamp"]           = datetime.now().isoformat()

    return {
        "status": "success",
        "message": "Memory audio therapy track successfully deleted. Restored standard environment sound."
    }


@app.post("/predict", response_model=PredictionResponse, summary="Predict Comfort Level")
async def predict_comfort(payload: PatientInput):
    if app_state["model"] is None:
        raise HTTPException(status_code=503, detail="Model not loaded.")

    input_df = pd.DataFrame([{"spo2": payload.spo2, "hr": payload.hr, "hrv": payload.hrv}])

    try:
        model        = app_state["model"]
        prediction   = model.predict(input_df)[0]
        probabilities = model.predict_proba(input_df)[0]
        class_prob_map = {
            str(cls): round(float(prob), 4)
            for cls, prob in zip(model.classes_, probabilities)
        }
        confidence = round(float(max(probabilities)), 4)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inference error: {e}")

    # SHAP explanation
    shap_explanation = {"spo2": 0.0, "hr": 0.0, "hrv": 0.0}
    if SHAP_AVAILABLE:
        try:
            explainer   = shap.TreeExplainer(model)
            shap_values = explainer.shap_values(input_df)
            class_idx   = list(model.classes_).index(prediction)
            feature_names = ["spo2", "hr", "hrv"]
            if isinstance(shap_values, list):
                vals = shap_values[class_idx][0]
            elif hasattr(shap_values, "ndim") and shap_values.ndim == 3:
                vals = shap_values[0, :, class_idx]
            else:
                vals = shap_values[0]
            total = sum(abs(v) for v in vals) or 1.0
            for i, fname in enumerate(feature_names):
                shap_explanation[fname] = round(float(vals[i] / total * 100), 2)
        except Exception as e:
            print(f"[SHAP Warning] {e}")

    scene      = CLASS_TO_SCENE_MAP.get(prediction, "Pool")
    scene_desc = SCENE_DESCRIPTIONS.get(scene, "")
    env_info   = ALL_ENVIRONMENTS.get(scene, ALL_ENVIRONMENTS["Pool"])
    all_scenes_for_class = [k for k, v in ALL_ENVIRONMENTS.items() if v["comfort_class"] == prediction]

    # Update active state for Unity polling
    active_environment_state["scene_name"]       = scene
    active_environment_state["comfort_class"]    = prediction
    active_environment_state["scene_file"]       = env_info["file"]
    active_environment_state["display_name"]     = env_info["display_name"]
    active_environment_state["confidence"]       = confidence
    active_environment_state["shap_explanation"] = shap_explanation
    active_environment_state["timestamp"]        = datetime.now().isoformat()

    # Safety advisory
    safety_advisory = None
    if payload.spo2 < 92.0:
        safety_advisory = (
            f"⚠ SAFETY ALERT: SpO2 ({payload.spo2}%) below 92%. "
            "Clinical evaluation recommended immediately."
        )
    elif payload.hr > 120.0 or payload.hr < 45.0:
        safety_advisory = (
            f"⚠ SAFETY ALERT: HR ({payload.hr} bpm) outside safe limits. "
            "Verify vital signs with clinical staff."
        )

    # Append to session log
    now = datetime.now()
    log_entry = {
        "date":          now.strftime("%Y-%m-%d"),
        "time":          now.strftime("%H:%M:%S"),
        "timestamp":     now.isoformat(),
        "spo2":          payload.spo2,
        "hr":            payload.hr,
        "hrv":           payload.hrv,
        "comfort_class": prediction,
        "scene":         scene,
        "confidence":    f"{confidence*100:.1f}%",
        "shap_top":      max(shap_explanation, key=lambda k: abs(shap_explanation[k]))
    }
    session_log.append(log_entry)
    if len(session_log) > 20:
        session_log.pop(0)

    return PredictionResponse(
        comfort_class=prediction,
        scene=scene,
        scene_description=scene_desc,
        confidence=confidence,
        probabilities=class_prob_map,
        shap_explanation=shap_explanation,
        all_scenes_for_class=all_scenes_for_class,
        demo_only=True,
        message="Experimental prediction using synthetic demonstration data.",
        safety_advisory=safety_advisory,
        timestamp=datetime.now().isoformat()
    )


# ── Dual-Screen Clinician Console ──────────────────────────────────────────

@app.get("/console", summary="Clinician VR Console")
@app.get("/demo",    summary="Clinician VR Console")
async def demo_dashboard():
    dist_index = os.path.join(FRONTEND_DIST, "index.html")
    if os.path.isfile(dist_index):
        return FileResponse(dist_index)
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="React frontend dist/index.html not found. Run 'npm run build' inside frontend/."
    )


if __name__ == "__main__":
    import uvicorn
    print("[Backend] Starting VitaVerse Phase 2 API on http://127.0.0.1:8000...")
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
