"""
VitaVerse Clinical Report Generator (PDF & CSV) + Scene Effectiveness Analytics
"""

import csv
import io
from collections import defaultdict
from datetime import datetime
from typing import Any, Dict, List
from fpdf import FPDF

from backend.models import Patient, TelemetryLog


def compute_scene_effectiveness(logs: List[TelemetryLog]) -> List[Dict[str, Any]]:
    """
    Compare consecutive vital readings while a scene was active to score how effectively
    each environment calms the patient (HR decrease, HRV increase, SpO2 stability).
    """
    if len(logs) < 2:
        return []

    stats = defaultdict(lambda: {"sessions": 0, "hr_deltas": [], "hrv_deltas": [], "spo2_deltas": []})
    for i in range(1, len(logs)):
        prev = logs[i - 1]
        curr = logs[i]
        scene = prev.scene_name
        stats[scene]["sessions"] += 1
        stats[scene]["hr_deltas"].append(float(curr.hr) - float(prev.hr))
        stats[scene]["hrv_deltas"].append(float(curr.hrv) - float(prev.hrv))
        stats[scene]["spo2_deltas"].append(float(curr.spo2) - float(prev.spo2))

    results: List[Dict[str, Any]] = []
    for scene, d in stats.items():
        avg_hr_delta = sum(d["hr_deltas"]) / len(d["hr_deltas"])
        avg_hrv_delta = sum(d["hrv_deltas"]) / len(d["hrv_deltas"])
        avg_spo2_delta = sum(d["spo2_deltas"]) / len(d["spo2_deltas"])
        # Score 0-100: baseline 65 + reward HR drop + reward HRV rise + reward SpO2 rise
        raw_score = 65.0 + (-avg_hr_delta * 1.5) + (avg_hrv_delta * 1.2) + (avg_spo2_delta * 3.0)
        score = round(max(10.0, min(99.0, raw_score)), 1)
        results.append({
            "scene": scene,
            "transitions": d["sessions"],
            "avg_hr_delta": round(avg_hr_delta, 1),
            "avg_hrv_delta": round(avg_hrv_delta, 1),
            "avg_spo2_delta": round(avg_spo2_delta, 1),
            "effectiveness_score": score,
        })

    results.sort(key=lambda x: x["effectiveness_score"], reverse=True)
    return results


def generate_patient_csv(patient: Patient, logs: List[TelemetryLog]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([
        "Patient Code", "Name", "Ward", "Timestamp", "SpO2 (%)", "HR (bpm)",
        "HRV (ms)", "Comfort Tier", "Confidence", "VR Scene", "Top SHAP Driver", "Safety Advisory"
    ])
    for log in logs:
        writer.writerow([
            patient.patient_code,
            patient.name,
            patient.ward,
            log.created_at.isoformat() if log.created_at else "",
            log.spo2,
            log.hr,
            log.hrv,
            log.comfort_class.upper(),
            f"{log.confidence * 100:.1f}%",
            log.scene_name,
            log.shap_top.upper(),
            log.safety_advisory or "None",
        ])
    return buf.getvalue()


def generate_patient_pdf(patient: Patient, logs: List[TelemetryLog]) -> bytes:
    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()

    # Header
    pdf.set_font("Helvetica", "B", 16)
    pdf.cell(pdf.epw, 10, "VitaVerse - Clinical Palliative VR Shift Report", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(pdf.epw, 6, f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(3)

    # Patient Info
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(pdf.epw, 8, "Patient Profile & Calibration Baseline", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(pdf.epw, 6, f"Patient ID: {patient.patient_code}   |   Name: {patient.name}   |   Ward: {patient.ward}", new_x="LMARGIN", new_y="NEXT")
    pdf.cell(pdf.epw, 6, f"Personalized Baseline -> SpO2: {patient.baseline_spo2}% | HR: {patient.baseline_hr} bpm | HRV: {patient.baseline_hrv} ms", new_x="LMARGIN", new_y="NEXT")
    pdf.set_x(pdf.l_margin)
    pdf.multi_cell(pdf.epw, 6, f"Comfort Preferences: {patient.comfort_preferences or 'N/A'}")
    if patient.clinical_notes:
        pdf.set_x(pdf.l_margin)
        pdf.multi_cell(pdf.epw, 6, f"Clinical Notes: {patient.clinical_notes}")
    pdf.ln(3)

    # Comfort Tier Summary
    tier_counts = {"calm": 0, "adjust": 0, "support": 0}
    alerts = []
    for l in logs:
        tier_counts[l.comfort_class] = tier_counts.get(l.comfort_class, 0) + 1
        if l.safety_advisory:
            alerts.append((l.created_at.strftime("%H:%M:%S") if l.created_at else "", l.safety_advisory))

    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(pdf.epw, 8, f"Shift Summary ({len(logs)} Telemetry Readings)", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(pdf.epw, 6, f"CALM: {tier_counts['calm']}   |   ADJUST: {tier_counts['adjust']}   |   SUPPORT: {tier_counts['support']}   |   Safety Alerts: {len(alerts)}", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(2)

    if alerts:
        pdf.set_font("Helvetica", "B", 11)
        pdf.cell(pdf.epw, 7, "Safety Advisories Triggered:", new_x="LMARGIN", new_y="NEXT")
        pdf.set_font("Helvetica", "", 9)
        for ts, msg in alerts[-8:]:
            clean_msg = msg.encode("latin-1", "replace").decode("latin-1")
            pdf.set_x(pdf.l_margin)
            pdf.multi_cell(pdf.epw, 5, f"- [{ts}] {clean_msg}")
        pdf.ln(2)

    # Scene Effectiveness
    eff = compute_scene_effectiveness(logs)
    if eff:
        pdf.set_font("Helvetica", "B", 11)
        pdf.cell(pdf.epw, 7, "Before vs. After VR Scene Effectiveness:", new_x="LMARGIN", new_y="NEXT")
        pdf.set_font("Helvetica", "", 9)
        for item in eff:
            pdf.cell(
                pdf.epw, 5,
                f"- {item['scene']}: Score {item['effectiveness_score']}/100 "
                f"(Avg dHR: {item['avg_hr_delta']:+.1f} bpm, dHRV: {item['avg_hrv_delta']:+.1f} ms, n={item['transitions']})",
                new_x="LMARGIN", new_y="NEXT",
            )
        pdf.ln(2)

    # Recent Logs Table
    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(pdf.epw, 7, "Recent Telemetry & SHAP Audit Trail (Last 15)", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "B", 8)
    pdf.cell(22, 6, "Time", 1)
    pdf.cell(16, 6, "SpO2", 1)
    pdf.cell(16, 6, "HR", 1)
    pdf.cell(16, 6, "HRV", 1)
    pdf.cell(22, 6, "Tier", 1)
    pdf.cell(35, 6, "Scene", 1)
    pdf.cell(20, 6, "Conf", 1)
    pdf.cell(25, 6, "SHAP Top", 1)
    pdf.ln()

    pdf.set_font("Helvetica", "", 8)
    for l in logs[-15:]:
        ts = l.created_at.strftime("%H:%M:%S") if l.created_at else ""
        pdf.cell(22, 6, ts, 1)
        pdf.cell(16, 6, f"{l.spo2:.1f}%", 1)
        pdf.cell(16, 6, f"{l.hr:.0f}", 1)
        pdf.cell(16, 6, f"{l.hrv:.0f}", 1)
        pdf.cell(22, 6, l.comfort_class.upper(), 1)
        pdf.cell(35, 6, l.scene_name[:18], 1)
        pdf.cell(20, 6, f"{l.confidence * 100:.1f}%", 1)
        pdf.cell(25, 6, l.shap_top.upper(), 1)
        pdf.ln()

    return bytes(pdf.output())
