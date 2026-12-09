"""
VitaVerse Database Service Helpers
Handles schema initialization, default patient seeding, and CRUD helpers.
"""

import os
from datetime import datetime
from typing import Any, Dict, List, Optional
from sqlalchemy import inspect, text
from sqlalchemy.orm import Session

from backend.database import Base, SessionLocal, engine
from backend.models import ActiveVRState, CustomMedia, Patient, TelemetryLog


def _ensure_baseline_columns() -> None:
    """Safely add baseline_* columns to existing patients tables without dropping data."""
    inspector = inspect(engine)
    if "patients" not in inspector.get_table_names():
        return
    existing = {col["name"] for col in inspector.get_columns("patients")}
    alter_stmts = []
    if "baseline_spo2" not in existing:
        alter_stmts.append("ALTER TABLE patients ADD COLUMN baseline_spo2 FLOAT NOT NULL DEFAULT 98.0")
    if "baseline_hr" not in existing:
        alter_stmts.append("ALTER TABLE patients ADD COLUMN baseline_hr FLOAT NOT NULL DEFAULT 72.0")
    if "baseline_hrv" not in existing:
        alter_stmts.append("ALTER TABLE patients ADD COLUMN baseline_hrv FLOAT NOT NULL DEFAULT 65.0")
    if alter_stmts:
        with engine.begin() as conn:
            for stmt in alter_stmts:
                conn.execute(text(stmt))


def init_db_and_seed(all_environments: Dict[str, Dict[str, Any]], uploads_dir: str) -> None:
    """Create PostgreSQL tables if missing, seed default patient, and restore custom panoramas."""
    Base.metadata.create_all(bind=engine)
    _ensure_baseline_columns()

    db = SessionLocal()
    try:
        patient = db.query(Patient).filter(Patient.is_active == True).first()
        if not patient:
            patient = db.query(Patient).first()
            if patient:
                patient.is_active = True
                db.commit()
            else:
                patient = Patient(
                    patient_code="#VV-4029",
                    name="Palliative Care Patient",
                    ward="Palliative Care VR-3",
                    comfort_preferences="Prefers tranquil water & nature scenes; gentle ambient audio.",
                    clinical_notes="Initial baseline monitoring profile.",
                    is_active=True,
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
                    shap_spo2=0.0,
                    shap_hr=0.0,
                    shap_hrv=0.0,
                    memory_audio_active=False,
                    memory_audio_filename="",
                    memory_audio_title="",
                    memory_audio_url="",
                    updated_at=datetime.now(),
                )
                db.add(vr_state)
                db.commit()

        # Restore persisted custom panoramas and Tab 5 AI worlds into runtime ALL_ENVIRONMENTS
        custom_panoramas = (
            db.query(CustomMedia)
            .filter(CustomMedia.media_type.in_(["panorama", "ai_world"]))
            .all()
        )
        for media in custom_panoramas:
            if os.path.exists(os.path.join(uploads_dir, media.file_key)):
                all_environments[media.file_key] = {
                    "comfort_class": media.comfort_class or "calm",
                    "file": media.file_key,
                    "display_name": media.display_name,
                    "description": "Custom clinician/patient uploaded 360° personal therapeutic environment.",
                    "emoji": "📷",
                }
    finally:
        db.close()


def get_active_patient(db: Session) -> Patient:
    """Return the currently active patient, ensuring one always exists."""
    patient = db.query(Patient).filter(Patient.is_active == True).first()
    if patient:
        if not patient.vr_state:
            _create_default_vr_state(db, patient)
        return patient

    patient = db.query(Patient).first()
    if patient:
        patient.is_active = True
        db.commit()
        db.refresh(patient)
        if not patient.vr_state:
            _create_default_vr_state(db, patient)
        return patient

    patient = Patient(
        patient_code="#VV-4029",
        name="Palliative Care Patient",
        ward="Palliative Care VR-3",
        comfort_preferences="Prefers tranquil water & nature scenes; gentle ambient audio.",
        clinical_notes="",
        is_active=True,
        created_at=datetime.now(),
    )
    db.add(patient)
    db.flush()
    _create_default_vr_state(db, patient)
    db.commit()
    db.refresh(patient)
    return patient


def _create_default_vr_state(db: Session, patient: Patient) -> ActiveVRState:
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
    db.refresh(vr_state)
    return vr_state


def serialize_vr_state(vr_state: ActiveVRState, patient: Optional[Patient] = None) -> Dict[str, Any]:
    return {
        "patient_code": patient.patient_code if patient else "#VV-4029",
        "ward": patient.ward if patient else "Palliative Care VR-3",
        "scene_name": vr_state.scene_name,
        "comfort_class": vr_state.comfort_class,
        "scene_file": vr_state.scene_file,
        "display_name": vr_state.display_name,
        "photo_url": vr_state.photo_url,
        "confidence": vr_state.confidence,
        "shap_explanation": {
            "spo2": vr_state.shap_spo2,
            "hr": vr_state.shap_hr,
            "hrv": vr_state.shap_hrv,
        },
        "memory_audio_active": vr_state.memory_audio_active,
        "memory_audio_url": vr_state.memory_audio_url,
        "memory_audio_title": vr_state.memory_audio_title,
        "timestamp": vr_state.updated_at.isoformat() if vr_state.updated_at else datetime.now().isoformat(),
    }


def serialize_memory_audio(vr_state: ActiveVRState) -> Dict[str, Any]:
    return {
        "active": vr_state.memory_audio_active,
        "filename": vr_state.memory_audio_filename,
        "title": vr_state.memory_audio_title,
        "audio_url": vr_state.memory_audio_url,
    }


def serialize_patient(patient: Patient) -> Dict[str, Any]:
    return {
        "id": patient.id,
        "patient_code": patient.patient_code,
        "name": patient.name,
        "ward": patient.ward,
        "comfort_preferences": patient.comfort_preferences,
        "clinical_notes": patient.clinical_notes,
        "baseline_spo2": patient.baseline_spo2,
        "baseline_hr": patient.baseline_hr,
        "baseline_hrv": patient.baseline_hrv,
        "is_active": patient.is_active,
        "created_at": patient.created_at.isoformat() if patient.created_at else None,
    }


def serialize_log(entry: TelemetryLog) -> Dict[str, Any]:
    dt = entry.created_at or datetime.now()
    return {
        "id": entry.id,
        "date": dt.strftime("%Y-%m-%d"),
        "time": dt.strftime("%H:%M:%S"),
        "timestamp": dt.isoformat(),
        "spo2": entry.spo2,
        "hr": entry.hr,
        "hrv": entry.hrv,
        "comfort_class": entry.comfort_class,
        "scene": entry.scene_name,
        "confidence": f"{entry.confidence * 100:.1f}%",
        "shap_top": entry.shap_top,
        "safety_advisory": entry.safety_advisory,
    }
