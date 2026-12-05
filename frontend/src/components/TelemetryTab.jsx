import React from 'react';
import {
  ClinicalHeartIcon,
  ClinicalOxygenIcon,
  ClinicalHrvIcon,
  AudioSpeakerIcon,
} from './MedicalIcons';

function SparklineChart({ sessionLog }) {
  // sessionLog is newest-first in state; reverse to chronological for chart
  const points = (sessionLog || []).slice().reverse().slice(-15);
  if (points.length < 2) {
    return (
      <div className="sparkline-empty">
        Run 2+ vital analyses to plot live SpO₂, Heart Rate &amp; HRV time-series trends.
      </div>
    );
  }

  const w = 440;
  const h = 92;
  const pad = 8;

  const buildPath = (vals, minV, maxV) => {
    return vals
      .map((v, i) => {
        const x = pad + (i / (vals.length - 1)) * (w - pad * 2);
        const norm = Math.max(0, Math.min(1, (v - minV) / Math.max(1, maxV - minV)));
        const y = h - pad - norm * (h - pad * 2);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const spo2Path = buildPath(points.map((p) => Number(p.spo2)), 80, 100);
  const hrPath = buildPath(points.map((p) => Number(p.hr)), 40, 150);
  const hrvPath = buildPath(points.map((p) => Number(p.hrv)), 5, 130);

  return (
    <div className="sparkline-card">
      <div className="sparkline-header">
        <span>Rolling Time-Series Trend ({points.length} readings)</span>
        <div className="sparkline-legend">
          <span style={{ color: '#38bdf8' }}>● SpO₂</span>
          <span style={{ color: '#fb7185' }}>● HR</span>
          <span style={{ color: '#34d399' }}>● HRV</span>
        </div>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="sparkline-svg">
        <line x1={pad} y1={h / 2} x2={w - pad} y2={h / 2} stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
        <path d={spo2Path} fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
        <path d={hrPath} fill="none" stroke="#fb7185" strokeWidth="2" strokeLinecap="round" />
        <path d={hrvPath} fill="none" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export default function TelemetryTab({
  spo2, setSpo2,
  hr, setHr,
  hrv, setHrv,
  analyze, resetForm, safetyAlert,
  comfortClass, confidence, tierMap, activeDisplayName, getAudioStatusText,
  shapValues, shapWaterfall, temporalSummary, getShapSummary,
  sessionLog,
  activePatient,
  prefsDraft, setPrefsDraft,
  notesDraft, setNotesDraft,
  baseSpo2Draft, setBaseSpo2Draft,
  baseHrDraft, setBaseHrDraft,
  baseHrvDraft, setBaseHrvDraft,
  handleSavePatientNotes, notesSavedMsg,
}) {
  return (
    <div className="panel-grid-2col">
      {/* Left Card: Patient Biofeedback Telemetry + Rolling Trend */}
      <div className="card">
        <div className="card-head">
          <span className="card-title">Patient Biofeedback Telemetry</span>
          <span className="card-tag">Lead II Active</span>
        </div>

        {/* SpO2 */}
        <div className="vital-tile spo2-tile">
          <div className="vital-top">
            <div className="vital-label-group">
              <span className="vital-label">SpO₂ Oxygen Saturation</span>
              <ClinicalOxygenIcon />
            </div>
            <span className="vital-norm">Baseline: {activePatient.baseline_spo2 ?? 98}%</span>
          </div>
          <div className="vital-num-row">
            <div><span className="vital-val spo2-val">{spo2.toFixed(1)}</span><span className="vital-unit">%</span></div>
            <span className={`vital-status-pill ${spo2 >= 95 ? 'pill-optimal' : spo2 >= 92 ? 'pill-caution' : 'pill-alert'}`}>
              {spo2 >= 95 ? '● Optimal Saturation' : spo2 >= 92 ? '⚠ Mild Hypoxia' : '🚨 Severe Hypoxia'}
            </span>
          </div>
          <div className="vital-meter-track">
            <div className="vital-meter-fill spo2-fill" style={{ width: `${Math.max(0, Math.min(100, (spo2 - 70) * (100 / 30)))}%` }}></div>
          </div>
          <input type="range" min="70" max="100" step="0.5" value={spo2} onChange={(e) => setSpo2(parseFloat(e.target.value))} />
        </div>

        {/* Heart Rate */}
        <div className="vital-tile hr-tile">
          <div className="vital-top">
            <div className="vital-label-group">
              <span className="vital-label">Heart Rate (Pulse)</span>
              <ClinicalHeartIcon hr={hr} />
            </div>
            <span className="vital-norm">Baseline: {Math.round(activePatient.baseline_hr ?? 72)} bpm</span>
          </div>
          <div className="vital-num-row">
            <div><span className="vital-val hr-val">{Math.round(hr)}</span><span className="vital-unit">bpm</span></div>
            <span className={`vital-status-pill ${hr >= 60 && hr <= 100 ? 'pill-optimal' : hr > 100 ? 'pill-alert' : 'pill-caution'}`}>
              {hr >= 60 && hr <= 100 ? '● Normal Sinus' : hr > 100 ? '▲ Tachycardia' : '▼ Bradycardia'}
            </span>
          </div>
          <div className="vital-meter-track">
            <div className="vital-meter-fill hr-fill" style={{ width: `${Math.max(0, Math.min(100, (hr / 180) * 100))}%` }}></div>
          </div>
          <input type="range" min="40" max="180" step="1" value={hr} onChange={(e) => setHr(parseFloat(e.target.value))} />
        </div>

        {/* HRV */}
        <div className="vital-tile hrv-tile">
          <div className="vital-top">
            <div className="vital-label-group">
              <span className="vital-label">Heart Rate Variability</span>
              <ClinicalHrvIcon />
            </div>
            <span className="vital-norm">Baseline: {Math.round(activePatient.baseline_hrv ?? 65)} ms</span>
          </div>
          <div className="vital-num-row">
            <div><span className="vital-val hrv-val">{Math.round(hrv)}</span><span className="vital-unit">ms</span></div>
            <span className={`vital-status-pill ${hrv >= 50 ? 'pill-optimal' : hrv >= 30 ? 'pill-caution' : 'pill-alert'}`}>
              {hrv >= 50 ? '● High Vagal Tone' : hrv >= 30 ? '● Moderate' : '▼ Autonomic Stress'}
            </span>
          </div>
          <div className="vital-meter-track">
            <div className="vital-meter-fill hrv-fill" style={{ width: `${Math.max(0, Math.min(100, (hrv / 180) * 100))}%` }}></div>
          </div>
          <input type="range" min="5" max="180" step="1" value={hrv} onChange={(e) => setHrv(parseFloat(e.target.value))} />
        </div>

        {/* Controls */}
        <div className="btn-row">
          <button className="btn btn-primary" onClick={() => analyze(spo2, hr, hrv)}>Analyze &amp; Stream to VR ▶</button>
          <button className="btn btn-secondary" onClick={resetForm}>Reset</button>
        </div>

        {safetyAlert && <div className="safety-banner">{safetyAlert}</div>}

        {/* Rolling Time-Series Trend */}
        <SparklineChart sessionLog={sessionLog} />
      </div>

      {/* Right Column: AI Comfort + SHAP Waterfall + Patient Baseline & Notes */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div className={`status-card ${comfortClass}`}>
          <div>
            <div className="card-head" style={{ marginBottom: '8px', paddingBottom: '6px' }}>
              <span className="card-title">AI Comfort Assessment</span>
              <span className="card-tag">Confidence: {(confidence * 100).toFixed(1)}%</span>
            </div>
            <div className="state-badge-row">
              <span className={`state-badge ${comfortClass}`}>{comfortClass.toUpperCase()}</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{tierMap[comfortClass] || ''}</span>
            </div>
            <div className="confidence-meter">
              <div className="confidence-fill" style={{ width: `${Math.min(100, Math.max(10, confidence * 100))}%` }}></div>
            </div>
          </div>

          <div className="active-scene-box">
            <div>
              <div className="active-scene-label">Now Active in VR Headset:</div>
              <div className="active-scene-name">{activeDisplayName}</div>
              {getAudioStatusText() && (
                <div style={{ fontSize: '0.78rem', color: '#38bdf8', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                  <AudioSpeakerIcon /> <span>{getAudioStatusText()}</span>
                </div>
              )}
            </div>
            <span className="headset-tag">● Live In Headset</span>
          </div>
        </div>

        {/* SHAP Waterfall / Directional Attribution */}
        <div className="card">
          <div className="card-head">
            <span className="card-title">Explainable AI (SHAP Waterfall)</span>
            <span className="card-tag">
              {temporalSummary?.spike_detected ? '⚡ Spike Detected' : 'Directional Drivers'}
            </span>
          </div>

          <div className="shap-bars">
            <div>
              <div className="shap-item-row">
                <span style={{ color: '#06b6d4', fontWeight: 600 }}>SpO₂ Saturation</span>
                <span style={{ fontWeight: 700 }}>{shapValues.spo2.toFixed(1)}%</span>
              </div>
              <div className="shap-bar-bg"><div className="shap-bar-fill bar-spo2" style={{ width: `${Math.min(100, shapValues.spo2)}%` }}></div></div>
            </div>
            <div>
              <div className="shap-item-row">
                <span style={{ color: '#f43f5e', fontWeight: 600 }}>Heart Rate (Pulse)</span>
                <span style={{ fontWeight: 700 }}>{shapValues.hr.toFixed(1)}%</span>
              </div>
              <div className="shap-bar-bg"><div className="shap-bar-fill bar-hr" style={{ width: `${Math.min(100, shapValues.hr)}%` }}></div></div>
            </div>
            <div>
              <div className="shap-item-row">
                <span style={{ color: '#10b981', fontWeight: 600 }}>Heart Rate Variability (HRV)</span>
                <span style={{ fontWeight: 700 }}>{shapValues.hrv.toFixed(1)}%</span>
              </div>
              <div className="shap-bar-bg"><div className="shap-bar-fill bar-hrv" style={{ width: `${Math.min(100, shapValues.hrv)}%` }}></div></div>
            </div>
          </div>

          {shapWaterfall && shapWaterfall.length > 0 && (
            <div className="shap-waterfall-list">
              {shapWaterfall.map((item) => (
                <div key={item.feature} className={`shap-wf-row ${item.pushes_toward ? 'wf-pos' : 'wf-neg'}`}>
                  <span>{item.pushes_toward ? '▲' : '▼'}</span>
                  <span>{item.narrative}</span>
                </div>
              ))}
            </div>
          )}

          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '8px', lineHeight: 1.4 }}>
            {getShapSummary()}
          </div>
        </div>

        {/* Patient Baseline Calibration & Clinical Notes */}
        <div className="card">
          <div className="card-head" style={{ marginBottom: '8px', paddingBottom: '6px' }}>
            <span className="card-title">Adaptive Baseline &amp; Clinical Notes</span>
            <span className="card-tag">{activePatient.patient_code}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '8px' }}>
            <div>
              <label className="mini-label">Base SpO₂ %</label>
              <input type="number" step="0.5" min="70" max="100" className="modal-input" value={baseSpo2Draft} onChange={(e) => setBaseSpo2Draft(parseFloat(e.target.value) || 98)} />
            </div>
            <div>
              <label className="mini-label">Base HR bpm</label>
              <input type="number" step="1" min="30" max="220" className="modal-input" value={baseHrDraft} onChange={(e) => setBaseHrDraft(parseFloat(e.target.value) || 72)} />
            </div>
            <div>
              <label className="mini-label">Base HRV ms</label>
              <input type="number" step="1" min="1" max="250" className="modal-input" value={baseHrvDraft} onChange={(e) => setBaseHrvDraft(parseFloat(e.target.value) || 65)} />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <input
              type="text"
              className="modal-input"
              value={prefsDraft}
              onChange={(e) => setPrefsDraft(e.target.value)}
              placeholder="Comfort preferences (e.g. COPD baseline, prefers water)"
            />
            <textarea
              rows={2}
              className="notes-textarea"
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              placeholder="Clinician shift notes..."
            />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
              <button type="button" className="btn btn-secondary" style={{ padding: '7px 14px', fontSize: '0.76rem' }} onClick={handleSavePatientNotes}>
                Save Baseline &amp; Notes
              </button>
              {notesSavedMsg && (
                <span style={{ fontSize: '0.74rem', color: '#34d399', fontWeight: 700 }}>✓ {notesSavedMsg}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
