"""
VitaVerse - Local Python API Backend
=====================================
Project: VitaVerse — AI-Driven Personalized Virtual Reality for Comfort and Distraction in Palliative Care
Phase: Phase 2 — Dual-Screen Clinician Console + SHAP Explainability + PostgreSQL Persistence

FastAPI service providing real-time comfort classification, SHAP explanations,
multi-patient PostgreSQL persistence, and dual-screen browser control for the Unity VR client.
"""

import os
import json
import asyncio
import tempfile
from datetime import datetime
from typing import Dict, List, Optional, Any
from contextlib import asynccontextmanager
import re

from fastapi import Depends, FastAPI, HTTPException, Request, Response, status, UploadFile, File, Form, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session
import pandas as pd
import joblib

from backend.database import get_db
from backend.models import CustomMedia, Patient, TelemetryLog, ActiveVRState
from backend.db_service import (
    get_active_patient,
    init_db_and_seed,
    serialize_log,
    serialize_memory_audio,
    serialize_patient,
    serialize_vr_state,
)
from backend.ws_manager import ws_manager
from backend.reports import compute_scene_effectiveness, generate_patient_csv, generate_patient_pdf
from backend.world_gen import build_vr_world, transcribe_wav_clip
from ml.calibration import (
    apply_baseline_calibration,
    compute_temporal_features,
    format_shap_waterfall,
)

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

# ── In-memory ML model state ───────────────────────────────────────────────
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
try:
    init_db_and_seed(ALL_ENVIRONMENTS, UPLOADS_DIR)
    print("[Backend] Database initialized and seeded.")
except Exception as db_err:
    print(f"[Backend WARNING] Database init deferred: {db_err}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("[Backend] Initializing VitaVerse Phase 2 API...")
    load_model_and_metadata()
    init_db_and_seed(ALL_ENVIRONMENTS, UPLOADS_DIR)
    yield
    print("[Backend] Shutting down VitaVerse API...")


app = FastAPI(
    title="VitaVerse Local API",
    description="Phase 2 — Dual-Screen Clinician Console + SHAP Explainability + PostgreSQL",
    version="2.1.0",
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
if os.path.isdir(UNITY_PANORAMA_DIR):
    app.mount("/panoramas", StaticFiles(directory=UNITY_PANORAMA_DIR), name="panoramas")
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
    shap_waterfall:    List[Dict[str, Any]] = []
    temporal_summary:  Optional[Dict[str, Any]] = None
    calibrated_vitals: Optional[Dict[str, float]] = None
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


class GenerateWorldPayload(BaseModel):
    prompt: str = Field(..., min_length=2, max_length=250)
    mood: str = Field("calm_day")
    mode: str = Field("auto")
    comfort_class: str = Field("calm")


class PatientCreatePayload(BaseModel):
    patient_code: str = Field(..., min_length=2, max_length=32)
    name: str = Field("Palliative Care Patient", max_length=120)
    ward: str = Field("Palliative Care VR-3", max_length=120)
    comfort_preferences: str = Field("Prefers tranquil water & nature scenes.")
    clinical_notes: str = Field("")
    baseline_spo2: float = Field(98.0, ge=70.0, le=100.0)
    baseline_hr: float = Field(72.0, ge=30.0, le=220.0)
    baseline_hrv: float = Field(65.0, ge=1.0, le=250.0)
    set_active: bool = True


class PatientUpdatePayload(BaseModel):
    name: Optional[str] = None
    ward: Optional[str] = None
    comfort_preferences: Optional[str] = None
    clinical_notes: Optional[str] = None
    baseline_spo2: Optional[float] = Field(None, ge=70.0, le=100.0)
    baseline_hr: Optional[float] = Field(None, ge=30.0, le=220.0)
    baseline_hrv: Optional[float] = Field(None, ge=1.0, le=250.0)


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
        "phase":    "Phase 2: Dual-Screen Clinician Console + SHAP Explainability + PostgreSQL",
        "status":   "online",
        "model_loaded": app_state["model"] is not None,
        "shap_available": SHAP_AVAILABLE,
        "environments": len(ALL_ENVIRONMENTS),
        "docs_url":  "/docs",
        "demo_dashboard_url": "/demo",
        "endpoints": {
            "health":   "/health",
            "patients": "/patients (GET/POST)",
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


@app.get("/environments", summary="All Panorama Environments")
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


# ── Multi-Patient / Multi-Ward Endpoints ───────────────────────────────────

@app.get("/patients", summary="List Patients & Active Patient")
async def list_patients(db: Session = Depends(get_db)):
    active = get_active_patient(db)
    patients = db.query(Patient).order_by(Patient.id.asc()).all()
    return {
        "patients": [serialize_patient(p) for p in patients],
        "active_patient": serialize_patient(active),
        "count": len(patients),
    }


@app.post("/patients", summary="Create New Patient Profile")
async def create_patient(payload: PatientCreatePayload, db: Session = Depends(get_db)):
    code = payload.patient_code.strip()
    if not code.startswith("#"):
        code = f"#{code}"
    existing = db.query(Patient).filter(Patient.patient_code == code).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Patient '{code}' already exists.")

    if payload.set_active:
        db.query(Patient).update({Patient.is_active: False})

    patient = Patient(
        patient_code=code,
        name=payload.name.strip() or "Palliative Care Patient",
        ward=payload.ward.strip() or "Palliative Care VR-3",
        comfort_preferences=payload.comfort_preferences.strip(),
        clinical_notes=payload.clinical_notes.strip(),
        baseline_spo2=payload.baseline_spo2,
        baseline_hr=payload.baseline_hr,
        baseline_hrv=payload.baseline_hrv,
        is_active=payload.set_active,
        created_at=datetime.now(),
    )
    db.add(patient)
    db.flush()

    vr_state = ActiveVRState(
        patient_id=patient.id,
        scene_name="Pool",
        comfort_class="calm",
        scene_file="pool_360.jpg",
        display_name="Tranquil Pool",
        photo_url="http://127.0.0.1:8000/static/pool_360.jpg",
        confidence=0.98,
        updated_at=datetime.now(),
    )
    db.add(vr_state)
    db.commit()
    db.refresh(patient)

    serialized_vr = serialize_vr_state(vr_state, patient)
    if payload.set_active:
        await ws_manager.broadcast("patient_switch", serialized_vr)

    return {
        "status": "success",
        "patient": serialize_patient(patient),
        "vr_state": serialized_vr,
    }


@app.post("/patients/{patient_code}/activate", summary="Switch Active Patient")
async def activate_patient(patient_code: str, db: Session = Depends(get_db)):
    code = patient_code if patient_code.startswith("#") else f"#{patient_code}"
    patient = db.query(Patient).filter(Patient.patient_code == code).first()
    if not patient:
        raise HTTPException(status_code=404, detail=f"Patient '{code}' not found.")

    db.query(Patient).update({Patient.is_active: False})
    patient.is_active = True
    db.commit()
    db.refresh(patient)

    active = get_active_patient(db)
    logs = (
        db.query(TelemetryLog)
        .filter(TelemetryLog.patient_id == active.id)
        .order_by(TelemetryLog.created_at.desc())
        .limit(20)
        .all()
    )
    logs.reverse()

    serialized_vr = serialize_vr_state(active.vr_state, active)
    await ws_manager.broadcast("patient_switch", serialized_vr)

    return {
        "status": "success",
        "active_patient": serialize_patient(active),
        "vr_state": serialized_vr,
        "memory_audio": serialize_memory_audio(active.vr_state),
        "session_log": [serialize_log(l) for l in logs],
    }


@app.patch("/patients/{patient_code}", summary="Update Patient Notes, Preferences & Baseline")
async def update_patient(patient_code: str, payload: PatientUpdatePayload, db: Session = Depends(get_db)):
    code = patient_code if patient_code.startswith("#") else f"#{patient_code}"
    patient = db.query(Patient).filter(Patient.patient_code == code).first()
    if not patient:
        raise HTTPException(status_code=404, detail=f"Patient '{code}' not found.")

    if payload.name is not None:
        patient.name = payload.name.strip()
    if payload.ward is not None:
        patient.ward = payload.ward.strip()
    if payload.comfort_preferences is not None:
        patient.comfort_preferences = payload.comfort_preferences.strip()
    if payload.clinical_notes is not None:
        patient.clinical_notes = payload.clinical_notes.strip()
    if payload.baseline_spo2 is not None:
        patient.baseline_spo2 = payload.baseline_spo2
    if payload.baseline_hr is not None:
        patient.baseline_hr = payload.baseline_hr
    if payload.baseline_hrv is not None:
        patient.baseline_hrv = payload.baseline_hrv

    db.commit()
    db.refresh(patient)
    return {"status": "success", "patient": serialize_patient(patient)}


@app.get("/patients/{patient_code}/effectiveness", summary="Before vs. After VR Effectiveness Ranking")
async def get_patient_effectiveness(patient_code: str, db: Session = Depends(get_db)):
    code = patient_code if patient_code.startswith("#") else f"#{patient_code}"
    patient = db.query(Patient).filter(Patient.patient_code == code).first()
    if not patient:
        raise HTTPException(status_code=404, detail=f"Patient '{code}' not found.")
    logs = (
        db.query(TelemetryLog)
        .filter(TelemetryLog.patient_id == patient.id)
        .order_by(TelemetryLog.created_at.asc())
        .all()
    )
    return {
        "patient_code": patient.patient_code,
        "effectiveness": compute_scene_effectiveness(logs),
    }


@app.delete("/patients/{patient_code}/effectiveness", summary="Reset Before vs. After VR Effectiveness History")
@app.post("/patients/{patient_code}/effectiveness/reset", summary="Reset Before vs. After VR Effectiveness History")
async def reset_patient_effectiveness(patient_code: str, db: Session = Depends(get_db)):
    code = patient_code if patient_code.startswith("#") else f"#{patient_code}"
    patient = db.query(Patient).filter(Patient.patient_code == code).first()
    if not patient:
        raise HTTPException(status_code=404, detail=f"Patient '{code}' not found.")
    deleted = (
        db.query(TelemetryLog)
        .filter(TelemetryLog.patient_id == patient.id)
        .delete(synchronize_session=False)
    )
    db.commit()
    return {
        "status": "success",
        "patient_code": patient.patient_code,
        "deleted_logs": deleted,
        "effectiveness": [],
    }


@app.get("/reports/{patient_code}/pdf", summary="Export Clinical Shift Report (PDF)")
async def export_patient_report_pdf(patient_code: str, db: Session = Depends(get_db)):
    code = patient_code if patient_code.startswith("#") else f"#{patient_code}"
    patient = db.query(Patient).filter(Patient.patient_code == code).first()
    if not patient:
        raise HTTPException(status_code=404, detail=f"Patient '{code}' not found.")
    logs = (
        db.query(TelemetryLog)
        .filter(TelemetryLog.patient_id == patient.id)
        .order_by(TelemetryLog.created_at.asc())
        .all()
    )
    pdf_bytes = generate_patient_pdf(patient, logs)
    safe_code = patient.patient_code.replace("#", "")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="VitaVerse_Report_{safe_code}.pdf"'},
    )


@app.get("/reports/{patient_code}/csv", summary="Export Clinical Telemetry Log (CSV)")
async def export_patient_report_csv(patient_code: str, db: Session = Depends(get_db)):
    code = patient_code if patient_code.startswith("#") else f"#{patient_code}"
    patient = db.query(Patient).filter(Patient.patient_code == code).first()
    if not patient:
        raise HTTPException(status_code=404, detail=f"Patient '{code}' not found.")
    logs = (
        db.query(TelemetryLog)
        .filter(TelemetryLog.patient_id == patient.id)
        .order_by(TelemetryLog.created_at.asc())
        .all()
    )
    csv_text = generate_patient_csv(patient, logs)
    safe_code = patient.patient_code.replace("#", "")
    return Response(
        content=csv_text,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="VitaVerse_Log_{safe_code}.csv"'},
    )


@app.post("/emergency-exit", summary="1-Click Emergency Exit VR / Fade to Calming Sanctuary")
async def emergency_exit_vr(db: Session = Depends(get_db)):
    patient = get_active_patient(db)
    vr = patient.vr_state
    home_info = ALL_ENVIRONMENTS.get("Home", ALL_ENVIRONMENTS["Pool"])

    vr.scene_name = "Home"
    vr.comfort_class = "support"
    vr.scene_file = home_info["file"]
    vr.display_name = "Calming Sanctuary (Safe Exit)"
    vr.photo_url = "http://127.0.0.1:8000/static/home_360.jpg"
    vr.confidence = 1.0
    vr.memory_audio_active = False
    vr.updated_at = datetime.now()
    db.commit()
    db.refresh(vr)

    serialized_vr = serialize_vr_state(vr, patient)
    await ws_manager.broadcast("emergency_exit", serialized_vr)
    return {
        "status": "success",
        "message": "Emergency fade to Calming Sanctuary activated.",
        "vr_state": serialized_vr,
    }


@app.post("/voice-transcribe", summary="Transcribe Browser Voice WAV Clip to Text")
async def transcribe_voice_audio(file: UploadFile = File(...)):
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty audio clip.")
    fd, tmp_path = tempfile.mkstemp(suffix=".wav", prefix="vitaverse_webmic_")
    os.close(fd)
    try:
        with open(tmp_path, "wb") as f:
            f.write(content)
        transcript, raw_peak = await asyncio.to_thread(transcribe_wav_clip, tmp_path)
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)

    if not transcript:
        msg = (
            f"Microphone received near-silence (signal={raw_peak}). Check Windows/browser mic mute."
            if raw_peak < 200
            else f"Audio received (signal={raw_peak}) — speak clearly (e.g. 'I want to go to Anna Centenary Library, Chennai')."
        )
        return {"status": "unmatched", "transcript": "", "audio_peak": raw_peak, "message": msg}

    return {"status": "success", "transcript": transcript, "audio_peak": raw_peak, "message": f"Heard: '{transcript}'"}


@app.post("/generate-vr-world", summary="Generate or Fetch 360° VR World from Real Map / Voice Prompt")
async def generate_vr_world(payload: GenerateWorldPayload, db: Session = Depends(get_db)):
    try:
        world = await asyncio.to_thread(build_vr_world, payload.prompt, payload.mood, payload.mode)
    except ValueError as err:
        raise HTTPException(status_code=404, detail=str(err))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"World generation error: {exc}")

    slug = re.sub(r"[^a-zA-Z0-9]+", "_", world["query"].lower()).strip("_")[:36] or "world"
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    clean_filename = f"custom_gen_{timestamp}_{slug}.jpg"

    upload_path = os.path.join(UPLOADS_DIR, clean_filename)
    with open(upload_path, "wb") as f:
        f.write(world["image_bytes"])

    if os.path.isdir(UNITY_PANORAMA_DIR):
        unity_path = os.path.join(UNITY_PANORAMA_DIR, clean_filename)
        try:
            with open(unity_path, "wb") as f:
                f.write(world["image_bytes"])
        except Exception as e:
            print(f"[WorldGen Warning] Failed to mirror to Unity folder: {e}")

    display_title = world["display_name"]
    photo_url = f"http://127.0.0.1:8000/static/uploads/{clean_filename}"
    comfort_cls = payload.comfort_class if payload.comfort_class in ("calm", "adjust", "support") else "calm"

    ALL_ENVIRONMENTS[clean_filename] = {
        "comfort_class": comfort_cls,
        "file": clean_filename,
        "display_name": display_title,
        "description": f"Generated via {world['source']}: {world['query']}",
        "emoji": "🌍",
    }

    patient = get_active_patient(db)
    now = datetime.now()
    db.add(CustomMedia(
        patient_id=patient.id,
        media_type="ai_world",
        file_key=clean_filename,
        display_name=display_title,
        comfort_class=comfort_cls,
        file_url=photo_url,
        created_at=now,
    ))

    vr = patient.vr_state
    vr.scene_name = clean_filename
    vr.comfort_class = comfort_cls
    vr.scene_file = clean_filename
    vr.display_name = display_title
    vr.photo_url = photo_url
    vr.confidence = 1.0
    vr.updated_at = now

    latest_log = (
        db.query(TelemetryLog)
        .filter(TelemetryLog.patient_id == patient.id)
        .order_by(TelemetryLog.created_at.desc())
        .first()
    )
    audit_scene_label = f"AI Environment: {display_title}"[:100]
    db.add(TelemetryLog(
        patient_id=patient.id,
        spo2=latest_log.spo2 if latest_log else patient.baseline_spo2,
        hr=latest_log.hr if latest_log else patient.baseline_hr,
        hrv=latest_log.hrv if latest_log else patient.baseline_hrv,
        comfort_class=comfort_cls,
        confidence=1.0,
        scene_name=audit_scene_label,
        shap_spo2=0.0,
        shap_hr=0.0,
        shap_hrv=0.0,
        shap_top="ai_world",
        safety_advisory=None,
        created_at=now,
    ))
    db.commit()
    db.refresh(vr)

    serialized_vr = serialize_vr_state(vr, patient)
    await ws_manager.broadcast("scene_change", serialized_vr)

    return {
        "status": "success",
        "message": f"Loaded '{display_title}' ({world['source']}) into VR headset.",
        "scene_name": clean_filename,
        "display_name": display_title,
        "file": clean_filename,
        "photo_url": photo_url,
        "source": world["source"],
        "geo": world["geo"],
        "vr_state": serialized_vr,
    }


@app.websocket("/ws/vr-sync")
async def websocket_vr_sync(websocket: WebSocket, db: Session = Depends(get_db)):
    await ws_manager.connect(websocket)
    try:
        patient = get_active_patient(db)
        await websocket.send_json({"event": "connected", "data": serialize_vr_state(patient.vr_state, patient)})
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception:
        ws_manager.disconnect(websocket)


# ── Session Log & VR Sync Endpoints ────────────────────────────────────────

@app.get("/session-log", summary="Session Log (PostgreSQL)")
async def get_session_log(db: Session = Depends(get_db)):
    patient = get_active_patient(db)
    logs = (
        db.query(TelemetryLog)
        .filter(TelemetryLog.patient_id == patient.id)
        .order_by(TelemetryLog.created_at.desc())
        .limit(20)
        .all()
    )
    logs.reverse()
    serialized = [serialize_log(entry) for entry in logs]
    return {"session_log": serialized, "count": len(serialized), "patient_code": patient.patient_code}


@app.get("/active-environment", summary="Get Active Scene (polled by Unity VR)")
async def get_active_environment(db: Session = Depends(get_db)):
    patient = get_active_patient(db)
    return serialize_vr_state(patient.vr_state, patient)


@app.post("/active-environment", summary="Set Active Scene (called by browser console)")
async def set_active_environment(payload: SetActiveEnvironmentPayload, db: Session = Depends(get_db)):
    patient = get_active_patient(db)
    vr = patient.vr_state
    env_info = ALL_ENVIRONMENTS.get(payload.scene_name, {})
    file_name = payload.scene_file or env_info.get("file", "pool_360.jpg")

    vr.scene_name    = payload.scene_name
    vr.comfort_class = payload.comfort_class
    vr.scene_file    = file_name
    vr.display_name  = payload.display_name or env_info.get("display_name", payload.scene_name)
    vr.photo_url     = payload.photo_url or f"http://127.0.0.1:8000/static/uploads/{file_name}"
    vr.confidence    = payload.confidence or 1.0
    vr.updated_at    = datetime.now()

    db.commit()
    db.refresh(vr)
    serialized = serialize_vr_state(vr, patient)
    await ws_manager.broadcast("scene_change", serialized)
    return serialized


@app.post("/upload-panorama", summary="Upload Custom 360° Photo for Unity VR")
async def upload_panorama(
    file: UploadFile = File(...),
    comfort_class: str = Form("calm"),
    title: Optional[str] = Form(None),
    db: Session = Depends(get_db),
):
    """
    Clinician/User uploads an equirectangular 360° photo (.jpg, .jpeg, .png, .exr).
    Saves it locally, mirrors to Unity Assets/Panoramas folder, persists metadata to DB,
    and syncs immediately to Unity VR.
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

    upload_path = os.path.join(UPLOADS_DIR, clean_filename)
    with open(upload_path, "wb") as f:
        f.write(content)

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

    ALL_ENVIRONMENTS[clean_filename] = {
        "comfort_class": comfort_class,
        "file": clean_filename,
        "display_name": display_title,
        "description": "Custom clinician/patient uploaded 360° personal therapeutic environment.",
        "emoji": "📷"
    }

    patient = get_active_patient(db)
    db.add(CustomMedia(
        patient_id=patient.id,
        media_type="panorama",
        file_key=clean_filename,
        display_name=display_title,
        comfort_class=comfort_class,
        file_url=photo_url,
        created_at=datetime.now(),
    ))

    vr = patient.vr_state
    vr.scene_name    = clean_filename
    vr.comfort_class = comfort_class
    vr.scene_file    = clean_filename
    vr.display_name  = display_title
    vr.photo_url     = photo_url
    vr.confidence    = 1.0
    vr.updated_at    = datetime.now()
    db.commit()
    db.refresh(vr)
    await ws_manager.broadcast("scene_change", serialize_vr_state(vr, patient))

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
async def delete_custom_panorama(filename: str, db: Session = Depends(get_db)):
    clean_filename = os.path.basename(filename)
    if not clean_filename.startswith("custom_"):
        raise HTTPException(
            status_code=400,
            detail="Safety restriction: only custom uploaded panoramas (starting with 'custom_') can be deleted."
        )

    upload_file_path = os.path.join(UPLOADS_DIR, clean_filename)
    if os.path.exists(upload_file_path):
        try:
            os.remove(upload_file_path)
        except Exception as e:
            print(f"[Delete Error] Backend file: {e}")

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

    ALL_ENVIRONMENTS.pop(clean_filename, None)
    db.query(CustomMedia).filter(CustomMedia.file_key == clean_filename).delete()

    patient = get_active_patient(db)
    vr = patient.vr_state
    reset_to_default = False
    if vr.scene_file == clean_filename or vr.scene_name == clean_filename:
        pool_info = ALL_ENVIRONMENTS.get("Pool", {})
        vr.scene_name    = "Pool"
        vr.comfort_class = "calm"
        vr.scene_file    = pool_info.get("file", "pool_360.jpg")
        vr.display_name  = pool_info.get("display_name", "Tranquil Pool")
        vr.photo_url     = "http://127.0.0.1:8000/static/pool_360.jpg"
        vr.confidence    = 0.98
        vr.updated_at    = datetime.now()
        reset_to_default = True

    db.commit()

    return {
        "status": "success",
        "message": f"Successfully deleted custom photo '{clean_filename}'.",
        "file": clean_filename,
        "reset_to_default": reset_to_default,
        "active_scene": vr.scene_name
    }


# ── Memory Audio Therapy Endpoints ─────────────────────────────────────────

@app.get("/memory-audio", summary="Get Memory Audio Therapy state")
async def get_memory_audio(db: Session = Depends(get_db)):
    patient = get_active_patient(db)
    return serialize_memory_audio(patient.vr_state)


@app.post("/upload-memory-audio", summary="Upload Memory Audio Therapy track")
async def upload_memory_audio(
    file: UploadFile = File(...),
    title: Optional[str] = Form(None),
    db: Session = Depends(get_db),
):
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

    upload_path = os.path.join(UPLOADS_DIR, clean_filename)
    with open(upload_path, "wb") as f:
        f.write(content)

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

    patient = get_active_patient(db)
    db.add(CustomMedia(
        patient_id=patient.id,
        media_type="memory_audio",
        file_key=clean_filename,
        display_name=display_title,
        comfort_class=None,
        file_url=audio_url,
        created_at=datetime.now(),
    ))

    vr = patient.vr_state
    vr.memory_audio_active   = True
    vr.memory_audio_filename = clean_filename
    vr.memory_audio_title    = display_title
    vr.memory_audio_url      = audio_url
    vr.updated_at            = datetime.now()
    db.commit()
    db.refresh(vr)
    await ws_manager.broadcast("memory_audio_update", serialize_vr_state(vr, patient))

    return {
        "status": "success",
        "message": f"Memory audio therapy track '{display_title}' uploaded and active.",
        "filename": clean_filename,
        "title": display_title,
        "audio_url": audio_url,
        "active": True
    }


@app.post("/memory-audio/toggle", summary="Toggle Memory Audio Therapy on/off")
async def toggle_memory_audio(payload: MemoryAudioTogglePayload, db: Session = Depends(get_db)):
    patient = get_active_patient(db)
    vr = patient.vr_state
    if not vr.memory_audio_filename:
        raise HTTPException(status_code=400, detail="No memory audio track has been uploaded.")

    vr.memory_audio_active = payload.active
    vr.updated_at = datetime.now()
    db.commit()
    db.refresh(vr)
    await ws_manager.broadcast("memory_audio_toggle", serialize_vr_state(vr, patient))

    return {
        "status": "success",
        "active": vr.memory_audio_active,
        "title": vr.memory_audio_title
    }


@app.delete("/memory-audio", summary="Delete Memory Audio Therapy track")
@app.post("/delete-memory-audio", summary="Delete Memory Audio Therapy track")
async def delete_memory_audio(db: Session = Depends(get_db)):
    patient = get_active_patient(db)
    vr = patient.vr_state
    clean_filename = vr.memory_audio_filename or ""
    if clean_filename:
        upload_file_path = os.path.join(UPLOADS_DIR, clean_filename)
        if os.path.exists(upload_file_path):
            try:
                os.remove(upload_file_path)
            except Exception as e:
                print(f"[Delete Error] Backend audio file: {e}")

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

        db.query(CustomMedia).filter(CustomMedia.file_key == clean_filename).delete()

    vr.memory_audio_active   = False
    vr.memory_audio_filename = ""
    vr.memory_audio_title    = ""
    vr.memory_audio_url      = ""
    vr.updated_at            = datetime.now()
    db.commit()
    db.refresh(vr)
    await ws_manager.broadcast("memory_audio_delete", serialize_vr_state(vr, patient))

    return {
        "status": "success",
        "message": "Memory audio therapy track successfully deleted. Restored standard environment sound."
    }


@app.post("/predict", response_model=PredictionResponse, summary="Predict Comfort Level")
async def predict_comfort(payload: PatientInput, db: Session = Depends(get_db)):
    if app_state["model"] is None:
        raise HTTPException(status_code=503, detail="Model not loaded.")

    patient = get_active_patient(db)
    recent_logs = (
        db.query(TelemetryLog)
        .filter(TelemetryLog.patient_id == patient.id)
        .order_by(TelemetryLog.created_at.desc())
        .limit(5)
        .all()
    )
    recent_logs.reverse()

    temporal = compute_temporal_features(recent_logs, payload.spo2, payload.hr, payload.hrv)
    calibrated = apply_baseline_calibration(
        temporal["smoothed_spo2"],
        temporal["smoothed_hr"],
        temporal["smoothed_hrv"],
        baseline_spo2=patient.baseline_spo2,
        baseline_hr=patient.baseline_hr,
        baseline_hrv=patient.baseline_hrv,
    )

    input_df = pd.DataFrame([calibrated])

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

    shap_explanation = {"spo2": 0.0, "hr": 0.0, "hrv": 0.0}
    shap_waterfall: List[Dict[str, Any]] = []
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
            shap_waterfall = format_shap_waterfall(
                vals,
                {"spo2": payload.spo2, "hr": payload.hr, "hrv": payload.hrv},
                str(prediction),
            )
        except Exception as e:
            print(f"[SHAP Warning] {e}")

    scene      = CLASS_TO_SCENE_MAP.get(prediction, "Pool")
    scene_desc = SCENE_DESCRIPTIONS.get(scene, "")
    env_info   = ALL_ENVIRONMENTS.get(scene, ALL_ENVIRONMENTS["Pool"])
    all_scenes_for_class = [k for k, v in ALL_ENVIRONMENTS.items() if v["comfort_class"] == prediction]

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

    now = datetime.now()
    shap_top = max(shap_explanation, key=lambda k: abs(shap_explanation[k]))

    vr = patient.vr_state
    vr.scene_name    = scene
    vr.comfort_class = prediction
    vr.scene_file    = env_info["file"]
    vr.display_name  = env_info["display_name"]
    vr.confidence    = confidence
    vr.shap_spo2     = shap_explanation["spo2"]
    vr.shap_hr       = shap_explanation["hr"]
    vr.shap_hrv      = shap_explanation["hrv"]
    vr.updated_at    = now

    db.add(TelemetryLog(
        patient_id=patient.id,
        spo2=payload.spo2,
        hr=payload.hr,
        hrv=payload.hrv,
        comfort_class=prediction,
        confidence=confidence,
        scene_name=scene,
        shap_spo2=shap_explanation["spo2"],
        shap_hr=shap_explanation["hr"],
        shap_hrv=shap_explanation["hrv"],
        shap_top=shap_top,
        safety_advisory=safety_advisory,
        created_at=now,
    ))
    db.commit()
    db.refresh(vr)

    ws_event = "safety_alert" if safety_advisory else "predict_update"
    ws_payload = serialize_vr_state(vr, patient)
    ws_payload["safety_advisory"] = safety_advisory
    await ws_manager.broadcast(ws_event, ws_payload)

    return PredictionResponse(
        comfort_class=prediction,
        scene=scene,
        scene_description=scene_desc,
        confidence=confidence,
        probabilities=class_prob_map,
        shap_explanation=shap_explanation,
        shap_waterfall=shap_waterfall,
        temporal_summary=temporal,
        calibrated_vitals=calibrated,
        all_scenes_for_class=all_scenes_for_class,
        demo_only=True,
        message="Experimental prediction using synthetic demonstration data.",
        safety_advisory=safety_advisory,
        timestamp=now.isoformat()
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
