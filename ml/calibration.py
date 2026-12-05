"""
VitaVerse ML Calibration, Temporal Trend & SHAP Waterfall Module
================================================================
Provides:
1. Per-patient adaptive baseline calibration (e.g., COPD patients with lower resting SpO2).
2. Temporal rate-of-change features (delta_hr, delta_hrv, rolling averages) to detect spikes
   while smoothing single-sample sensor jitter.
3. Directional SHAP waterfall explanations showing both % magnitude and clinical direction.
"""

from typing import Any, Dict, List, Sequence

STANDARD_REF = {"spo2": 98.0, "hr": 72.0, "hrv": 65.0}


def _clamp(val: float, low: float, high: float) -> float:
    return max(low, min(high, val))


def apply_baseline_calibration(
    spo2: float,
    hr: float,
    hrv: float,
    baseline_spo2: float = 98.0,
    baseline_hr: float = 72.0,
    baseline_hrv: float = 65.0,
) -> Dict[str, float]:
    """Shift raw vitals relative to the patient's personalized resting baseline."""
    cal_spo2 = _clamp(spo2 + (STANDARD_REF["spo2"] - baseline_spo2), 70.0, 100.0)
    cal_hr = _clamp(hr + (STANDARD_REF["hr"] - baseline_hr), 30.0, 220.0)
    cal_hrv = _clamp(hrv + (STANDARD_REF["hrv"] - baseline_hrv), 1.0, 250.0)
    return {
        "spo2": round(cal_spo2, 2),
        "hr": round(cal_hr, 2),
        "hrv": round(cal_hrv, 2),
    }


def compute_temporal_features(
    recent_logs: Sequence[Any],
    current_spo2: float,
    current_hr: float,
    current_hrv: float,
) -> Dict[str, Any]:
    """Compute rate-of-change deltas and rolling averages from recent patient logs."""
    if not recent_logs:
        return {
            "delta_spo2": 0.0,
            "delta_hr": 0.0,
            "delta_hrv": 0.0,
            "rolling_hr_avg": round(current_hr, 2),
            "rolling_hrv_avg": round(current_hrv, 2),
            "spike_detected": False,
            "smoothed_spo2": current_spo2,
            "smoothed_hr": current_hr,
            "smoothed_hrv": current_hrv,
        }

    prev = recent_logs[-1]
    delta_spo2 = round(current_spo2 - float(prev.spo2), 2)
    delta_hr = round(current_hr - float(prev.hr), 2)
    delta_hrv = round(current_hrv - float(prev.hrv), 2)

    window = list(recent_logs[-3:])
    rolling_hr_avg = round((sum(float(x.hr) for x in window) + current_hr) / (len(window) + 1), 2)
    rolling_hrv_avg = round((sum(float(x.hrv) for x in window) + current_hrv) / (len(window) + 1), 2)

    spike_detected = (delta_hr >= 15.0) or (delta_hrv <= -15.0) or (delta_spo2 <= -3.0)

    # Smooth single-sample noise unless a genuine rapid physiological spike occurred
    if spike_detected:
        smoothed_spo2, smoothed_hr, smoothed_hrv = current_spo2, current_hr, current_hrv
    else:
        smoothed_spo2 = round(0.75 * current_spo2 + 0.25 * float(prev.spo2), 2)
        smoothed_hr = round(0.75 * current_hr + 0.25 * rolling_hr_avg, 2)
        smoothed_hrv = round(0.75 * current_hrv + 0.25 * rolling_hrv_avg, 2)

    return {
        "delta_spo2": delta_spo2,
        "delta_hr": delta_hr,
        "delta_hrv": delta_hrv,
        "rolling_hr_avg": rolling_hr_avg,
        "rolling_hrv_avg": rolling_hrv_avg,
        "spike_detected": spike_detected,
        "smoothed_spo2": smoothed_spo2,
        "smoothed_hr": smoothed_hr,
        "smoothed_hrv": smoothed_hrv,
    }


def _describe_vital_level(feature: str, value: float) -> str:
    if feature == "spo2":
        if value >= 95.0:
            return f"Optimal SpO2 ({value:.1f}%)"
        if value >= 92.0:
            return f"Borderline SpO2 ({value:.1f}%)"
        return f"Low SpO2 ({value:.1f}%)"
    if feature == "hr":
        if value > 100.0:
            return f"Elevated HR ({value:.0f} bpm)"
        if value < 55.0:
            return f"Low HR ({value:.0f} bpm)"
        return f"Resting HR ({value:.0f} bpm)"
    # hrv
    if value >= 55.0:
        return f"High HRV ({value:.0f} ms)"
    if value >= 30.0:
        return f"Moderate HRV ({value:.0f} ms)"
    return f"Low HRV ({value:.0f} ms)"


def format_shap_waterfall(
    signed_vals: Sequence[float],
    raw_vitals: Dict[str, float],
    prediction: str,
) -> List[Dict[str, Any]]:
    """Convert signed TreeExplainer SHAP values into directional waterfall items."""
    feature_meta = [
        ("spo2", "SpO2 Saturation"),
        ("hr", "Heart Rate (Pulse)"),
        ("hrv", "Heart Rate Variability (HRV)"),
    ]
    total_abs = sum(abs(float(v)) for v in signed_vals) or 1.0
    cls_upper = prediction.upper()
    items: List[Dict[str, Any]] = []

    for idx, (key, label) in enumerate(feature_meta):
        sv = float(signed_vals[idx])
        pct = round(abs(sv) / total_abs * 100.0, 1)
        pushes_toward = sv >= 0
        direction = f"toward {cls_upper}" if pushes_toward else f"away from {cls_upper}"
        sign_str = f"+{pct:.1f}%" if pushes_toward else f"-{pct:.1f}%"
        desc = _describe_vital_level(key, float(raw_vitals[key]))
        verb = "pushed" if pushes_toward else "pulled"
        items.append({
            "feature": key,
            "label": label,
            "value": float(raw_vitals[key]),
            "pct": pct,
            "signed_impact": round(sv, 4),
            "pushes_toward": pushes_toward,
            "direction": direction,
            "narrative": f"{desc} {verb} {direction} ({sign_str})",
        })

    items.sort(key=lambda x: x["pct"], reverse=True)
    return items
