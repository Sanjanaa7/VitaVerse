"""
VitaVerse SQLAlchemy ORM Models
Tables: patients, telemetry_logs, active_vr_state, custom_media
"""

from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from backend.database import Base


class Patient(Base):
    __tablename__ = "patients"

    id = Column(Integer, primary_key=True, index=True)
    patient_code = Column(String(32), unique=True, nullable=False, index=True)
    name = Column(String(120), nullable=False, default="Palliative Patient")
    ward = Column(String(120), nullable=False, default="Palliative Care VR-3")
    comfort_preferences = Column(Text, nullable=False, default="Prefers calm water & nature scenes")
    clinical_notes = Column(Text, nullable=False, default="")
    baseline_spo2 = Column(Float, nullable=False, default=98.0)
    baseline_hr = Column(Float, nullable=False, default=72.0)
    baseline_hrv = Column(Float, nullable=False, default=65.0)
    is_active = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=datetime.now)

    telemetry_logs = relationship("TelemetryLog", back_populates="patient", cascade="all, delete-orphan")
    vr_state = relationship("ActiveVRState", back_populates="patient", uselist=False, cascade="all, delete-orphan")
    custom_media = relationship("CustomMedia", back_populates="patient")


class TelemetryLog(Base):
    __tablename__ = "telemetry_logs"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False, index=True)
    spo2 = Column(Float, nullable=False)
    hr = Column(Float, nullable=False)
    hrv = Column(Float, nullable=False)
    comfort_class = Column(String(20), nullable=False)
    confidence = Column(Float, nullable=False)
    scene_name = Column(String(100), nullable=False)
    shap_spo2 = Column(Float, nullable=False, default=0.0)
    shap_hr = Column(Float, nullable=False, default=0.0)
    shap_hrv = Column(Float, nullable=False, default=0.0)
    shap_top = Column(String(32), nullable=False, default="hrv")
    safety_advisory = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.now, index=True)

    patient = relationship("Patient", back_populates="telemetry_logs")


class ActiveVRState(Base):
    __tablename__ = "active_vr_state"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="CASCADE"), unique=True, nullable=False)
    scene_name = Column(String(100), nullable=False, default="Pool")
    comfort_class = Column(String(20), nullable=False, default="calm")
    scene_file = Column(String(255), nullable=False, default="pool_360.jpg")
    display_name = Column(String(150), nullable=False, default="Tranquil Pool")
    photo_url = Column(String(500), nullable=False, default="http://127.0.0.1:8000/static/pool_360.jpg")
    confidence = Column(Float, nullable=False, default=0.98)
    shap_spo2 = Column(Float, nullable=False, default=0.0)
    shap_hr = Column(Float, nullable=False, default=0.0)
    shap_hrv = Column(Float, nullable=False, default=0.0)
    memory_audio_active = Column(Boolean, nullable=False, default=False)
    memory_audio_filename = Column(String(255), nullable=False, default="")
    memory_audio_title = Column(String(255), nullable=False, default="")
    memory_audio_url = Column(String(500), nullable=False, default="")
    updated_at = Column(DateTime, nullable=False, default=datetime.now)

    patient = relationship("Patient", back_populates="vr_state")


class CustomMedia(Base):
    __tablename__ = "custom_media"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="SET NULL"), nullable=True, index=True)
    media_type = Column(String(32), nullable=False)  # "panorama" or "memory_audio"
    file_key = Column(String(255), unique=True, nullable=False)
    display_name = Column(String(255), nullable=False)
    comfort_class = Column(String(20), nullable=True)
    file_url = Column(String(500), nullable=False)
    created_at = Column(DateTime, nullable=False, default=datetime.now)

    patient = relationship("Patient", back_populates="custom_media")
