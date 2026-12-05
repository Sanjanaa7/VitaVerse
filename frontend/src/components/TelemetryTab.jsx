import React, { useState } from 'react';
import {
  ClinicalHeartIcon,
  ClinicalOxygenIcon,
  ClinicalHrvIcon,
  AudioSpeakerIcon,
} from './MedicalIcons';

function VitalsTrendChart({ sessionLog, activePatient }) {
  const [viewMode, setViewMode] = useState('stacked'); // 'stacked' | 'overlay'
  const [hoverIdx, setHoverIdx] = useState(null);

  // sessionLog is newest-first in state; reverse to chronological for chart
  const points = (sessionLog || []).slice().reverse().slice(-15);
  if (points.length < 2) {
    return (
      <div className="sparkline-empty">
        Run 2+ vital analyses to plot live SpO₂, Heart Rate &amp; HRV time-series trends.
      </div>
    );
  }

  const activePoint = hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : points[points.length - 1];
  const activePos = hoverIdx !== null && points[hoverIdx] ? hoverIdx : points.length - 1;

  const baseSpo2 = Number(activePatient?.baseline_spo2 ?? 98);
  const baseHr = Number(activePatient?.baseline_hr ?? 72);
  const baseHrv = Number(activePatient?.baseline_hrv ?? 65);

  const tracks = [
    {
      key: 'spo2',
      label: 'SpO₂ Oxygen',
      unit: '%',
      color: 'var(--spo2-color)',
      strokeColor: '#0284c7',
      gradId: 'gradSpo2',
      minV: 84,
      maxV: 100,
      baseline: baseSpo2,
      safeThreshold: { type: 'below', val: 92, color: 'rgba(239, 68, 68, 0.14)' },
      decimals: 1,
      higherIsBetter: true,
      values: points.map((p) => Number(p.spo2)),
    },
    {
      key: 'hr',
      label: 'Heart Rate',
      unit: 'bpm',
      color: 'var(--hr-color)',
      strokeColor: '#e11d48',
      gradId: 'gradHr',
      minV: 45,
      maxV: 145,
      baseline: baseHr,
      safeThreshold: { type: 'above', val: 100, color: 'rgba(245, 158, 11, 0.12)' },
      decimals: 0,
      higherIsBetter: false,
      values: points.map((p) => Number(p.hr)),
    },
    {
      key: 'hrv',
      label: 'HRV (Relaxation)',
      unit: 'ms',
      color: 'var(--hrv-color)',
      strokeColor: '#059669',
      gradId: 'gradHrv',
      minV: 10,
      maxV: 120,
      baseline: baseHrv,
      safeThreshold: { type: 'above', val: 50, color: 'rgba(16, 185, 129, 0.10)' },
      decimals: 0,
      higherIsBetter: true,
      values: points.map((p) => Number(p.hrv)),
    },
  ];

  const getY = (val, minV, maxV, h, padY) => {
    const norm = Math.max(0, Math.min(1, (val - minV) / Math.max(1, maxV - minV)));
    return h - padY - norm * (h - padY * 2);
  };

  const getX = (idx, total, w, padLeft, padRight) => {
    if (total <= 1) return padLeft;
    return padLeft + (idx / (total - 1)) * (w - padLeft - padRight);
  };

  const formatDelta = (track) => {
    const first = track.values[0];
    const last = track.values[track.values.length - 1];
    const diff = last - first;
    if (Math.abs(diff) < 0.2) return { text: 'Steady', cls: 'delta-neutral' };
    const sign = diff > 0 ? '+' : '';
    const arrow = diff > 0 ? '↑' : '↓';
    const improved = track.higherIsBetter ? diff > 0 : diff < 0;
    const hint = improved ? 'Calmer' : 'Higher stress';
    return {
      text: `${arrow} ${sign}${diff.toFixed(track.decimals)} ${track.unit} (${hint})`,
      cls: improved ? 'delta-good' : 'delta-warn',
    };
  };

  const firstTime = points[0]?.time || 'Start';
  const lastTime = points[points.length - 1]?.time || 'Now';

  return (
    <div className="sparkline-card">
      <div className="sparkline-header">
        <div>
          <span style={{ color: 'var(--text-main)', fontSize: '0.78rem' }}>Live Vitals Trend</span>
          <span style={{ marginLeft: '8px', color: 'var(--text-dim)', fontWeight: 600 }}>({points.length} readings)</span>
        </div>
        <div className="chart-toggle-group">
          <button
            type="button"
            className={`chart-toggle-btn ${viewMode === 'stacked' ? 'active' : ''}`}
            onClick={() => setViewMode('stacked')}
          >
            Stacked (Clear)
          </button>
          <button
            type="button"
            className={`chart-toggle-btn ${viewMode === 'overlay' ? 'active' : ''}`}
            onClick={() => setViewMode('overlay')}
          >
            Combined
          </button>
        </div>
      </div>

      {/* Hover / Active Point Readout Strip */}
      <div className="chart-readout-strip">
        <span className="readout-badge">
          {hoverIdx !== null ? `Reading #${activePos + 1}` : 'Latest'} · {activePoint.time || '--:--'}
        </span>
        <span style={{ color: 'var(--spo2-color)' }}>SpO₂: <strong>{Number(activePoint.spo2).toFixed(1)}%</strong></span>
        <span style={{ color: 'var(--hr-color)' }}>HR: <strong>{Math.round(Number(activePoint.hr))} bpm</strong></span>
        <span style={{ color: 'var(--hrv-color)' }}>HRV: <strong>{Math.round(Number(activePoint.hrv))} ms</strong></span>
        <span style={{ color: 'var(--text-muted)', marginLeft: 'auto', fontSize: '0.68rem' }}>
          {activePoint.scene || 'VR'} · {(activePoint.comfort_class || 'calm').toUpperCase()}
        </span>
      </div>

      {viewMode === 'stacked' ? (
        <div className="trend-tracks-list" onMouseLeave={() => setHoverIdx(null)}>
          {tracks.map((tr) => {
            const w = 420;
            const h = 58;
            const padL = 32;
            const padR = 10;
            const padY = 8;

            const coords = tr.values.map((v, i) => ({
              x: getX(i, tr.values.length, w, padL, padR),
              y: getY(v, tr.minV, tr.maxV, h, padY),
              val: v,
            }));

            const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
            const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${h - padY} L ${coords[0].x.toFixed(1)} ${h - padY} Z`;
            const baseY = getY(tr.baseline, tr.minV, tr.maxV, h, padY);
            const deltaInfo = formatDelta(tr);
            const displayedVal = tr.values[activePos];

            // Safe/alert zone rect
            let zoneRect = null;
            if (tr.safeThreshold) {
              const ty = getY(tr.safeThreshold.val, tr.minV, tr.maxV, h, padY);
              if (tr.safeThreshold.type === 'below') {
                zoneRect = { y: ty, height: Math.max(0, (h - padY) - ty), color: tr.safeThreshold.color };
              } else {
                zoneRect = { y: padY, height: Math.max(0, ty - padY), color: tr.safeThreshold.color };
              }
            }

            return (
              <div key={tr.key} className="trend-track-box">
                <div className="trend-track-top">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span className="track-dot" style={{ background: tr.strokeColor }} />
                    <strong style={{ color: 'var(--text-main)', fontSize: '0.73rem' }}>{tr.label}</strong>
                    <span className="track-base-tag">Base: {tr.baseline}{tr.unit}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className={`track-delta-pill ${deltaInfo.cls}`}>{deltaInfo.text}</span>
                    <span style={{ color: tr.color, fontWeight: 800, fontSize: '0.82rem', fontVariantNumeric: 'tabular-nums' }}>
                      {displayedVal.toFixed(tr.decimals)} {tr.unit}
                    </span>
                  </div>
                </div>

                <svg viewBox={`0 0 ${w} ${h}`} className="trend-track-svg">
                  <defs>
                    <linearGradient id={tr.gradId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={tr.strokeColor} stopOpacity="0.28" />
                      <stop offset="100%" stopColor={tr.strokeColor} stopOpacity="0.02" />
                    </linearGradient>
                  </defs>

                  {/* Zone shading */}
                  {zoneRect && (
                    <rect x={padL} y={zoneRect.y} width={w - padL - padR} height={zoneRect.height} fill={zoneRect.color} />
                  )}

                  {/* Y-axis max/min labels */}
                  <text x={padL - 4} y={padY + 5} textAnchor="end" fontSize="9" fill="#64748b">{tr.maxV}</text>
                  <text x={padL - 4} y={h - padY} textAnchor="end" fontSize="9" fill="#64748b">{tr.minV}</text>

                  {/* Patient baseline dashed line */}
                  <line
                    x1={padL}
                    y1={baseY}
                    x2={w - padR}
                    y2={baseY}
                    stroke="var(--baseline-stroke)"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />

                  {/* Area + Line */}
                  <path d={areaPath} fill={`url(#${tr.gradId})`} />
                  <path d={linePath} fill="none" stroke={tr.strokeColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

                  {/* Hover guide line */}
                  {hoverIdx !== null && coords[hoverIdx] && (
                    <line
                      x1={coords[hoverIdx].x}
                      y1={padY}
                      x2={coords[hoverIdx].x}
                      y2={h - padY}
                      stroke="var(--baseline-stroke)"
                      strokeWidth="1"
                    />
                  )}

                  {/* Interactive points */}
                  {coords.map((c, idx) => {
                    const isActive = idx === activePos;
                    return (
                      <g key={idx} onMouseEnter={() => setHoverIdx(idx)} style={{ cursor: 'pointer' }}>
                        <circle cx={c.x} cy={c.y} r="9" fill="transparent" />
                        <circle
                          cx={c.x}
                          cy={c.y}
                          r={isActive ? 4.2 : 2.6}
                          fill={isActive ? '#ffffff' : tr.strokeColor}
                          stroke={tr.strokeColor}
                          strokeWidth={isActive ? 2 : 0}
                        />
                      </g>
                    );
                  })}
                </svg>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="trend-track-box" onMouseLeave={() => setHoverIdx(null)}>
          <svg viewBox="0 0 440 112" className="sparkline-svg" style={{ height: '112px' }}>
            <line x1={12} y1={56} x2={428} y2={56} stroke="rgba(148,163,184,0.15)" strokeDasharray="3 3" />
            {tracks.map((tr) => {
              const coords = tr.values.map((v, i) => ({
                x: getX(i, tr.values.length, 440, 12, 12),
                y: getY(v, tr.minV, tr.maxV, 112, 10),
              }));
              const d = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
              return (
                <g key={tr.key}>
                  <path d={d} fill="none" stroke={tr.strokeColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  {coords.map((c, idx) => (
                    <circle
                      key={idx}
                      cx={c.x}
                      cy={c.y}
                      r={idx === activePos ? 4.2 : 2.4}
                      fill={idx === activePos ? '#fff' : tr.strokeColor}
                      stroke={tr.strokeColor}
                      strokeWidth={idx === activePos ? 2 : 0}
                      onMouseEnter={() => setHoverIdx(idx)}
                      style={{ cursor: 'pointer' }}
                    />
                  ))}
                </g>
              );
            })}
          </svg>
          <div className="sparkline-legend" style={{ justifyContent: 'center', marginTop: '4px' }}>
            <span style={{ color: 'var(--spo2-color)' }}>● SpO₂ (84–100%)</span>
            <span style={{ color: 'var(--hr-color)' }}>● HR (45–145 bpm)</span>
            <span style={{ color: 'var(--hrv-color)' }}>● HRV (10–120 ms)</span>
          </div>
        </div>
      )}

      <div className="chart-axis-footer">
        <span>Oldest: {firstTime}</span>
        <span>Dashed line = Patient&apos;s normal baseline · Hover dots to inspect</span>
        <span>Latest: {lastTime}</span>
      </div>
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
        <VitalsTrendChart sessionLog={sessionLog} activePatient={activePatient} />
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
                <div style={{ fontSize: '0.78rem', color: 'var(--accent-bright)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                  <AudioSpeakerIcon /> <span>{getAudioStatusText()}</span>
                </div>
              )}
            </div>
            <span className="headset-tag">● Live In Headset</span>
          </div>
        </div>

        {/* SHAP Waterfall / Directional Attribution */}
        {(() => {
          const totalShap = Math.max(0.01, shapValues.spo2 + shapValues.hr + shapValues.hrv);
          const spo2Share = (shapValues.spo2 / totalShap) * 100;
          const hrShare = (shapValues.hr / totalShap) * 100;
          const hrvShare = (shapValues.hrv / totalShap) * 100;
          const wfByKey = Object.fromEntries((shapWaterfall || []).map((w) => [w.feature, w]));
          const shapRows = [
            {
              key: 'spo2',
              label: 'SpO₂ Oxygen',
              valText: `${spo2.toFixed(1)}%`,
              pct: shapValues.spo2,
              share: spo2Share,
              color: 'var(--spo2-color)',
              barCls: 'bar-spo2',
            },
            {
              key: 'hr',
              label: 'Heart Rate',
              valText: `${Math.round(hr)} bpm`,
              pct: shapValues.hr,
              share: hrShare,
              color: 'var(--hr-color)',
              barCls: 'bar-hr',
            },
            {
              key: 'hrv',
              label: 'HRV (Relaxation)',
              valText: `${Math.round(hrv)} ms`,
              pct: shapValues.hrv,
              share: hrvShare,
              color: 'var(--hrv-color)',
              barCls: 'bar-hrv',
            },
          ];

          return (
            <div className="card">
              <div className="card-head">
                <span className="card-title">Why AI Chose &ldquo;{comfortClass.toUpperCase()}&rdquo;</span>
                <span className="card-tag">
                  {temporalSummary?.spike_detected ? '⚡ Spike Detected' : 'SHAP Breakdown'}
                </span>
              </div>

              {/* 100% Stacked Contribution Bar */}
              <div style={{ marginBottom: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
                  <span>Decision Influence Split (Total = 100%)</span>
                  <span>Largest bar = main reason</span>
                </div>
                <div className="shap-stacked-track" title="Relative share of SpO2, HR, and HRV in this AI decision">
                  <div style={{ width: `${spo2Share}%`, background: '#38bdf8' }} />
                  <div style={{ width: `${hrShare}%`, background: '#fb7185' }} />
                  <div style={{ width: `${hrvShare}%`, background: '#34d399' }} />
                </div>
              </div>

              <div className="shap-bars">
                {shapRows.map((row) => {
                  const wf = wfByKey[row.key];
                  const pushes = wf ? wf.pushes_toward : true;
                  return (
                    <div key={row.key} className="shap-driver-item">
                      <div className="shap-item-row" style={{ alignItems: 'center', marginBottom: '5px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                          <span style={{ color: row.color, fontWeight: 700 }}>{row.label}</span>
                          <span className="shap-reading-chip">{row.valText}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {wf && (
                            <span className={`shap-dir-pill ${pushes ? 'dir-push' : 'dir-pull'}`}>
                              {pushes ? `▲ Supports ${comfortClass.toUpperCase()}` : `▼ Counters ${comfortClass.toUpperCase()}`}
                            </span>
                          )}
                          <span style={{ fontWeight: 800, color: 'var(--text-main)', minWidth: '44px', textAlign: 'right' }}>
                            {row.pct.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div className="shap-bar-bg">
                        <div className={`shap-bar-fill ${row.barCls}`} style={{ width: `${Math.min(100, row.pct)}%` }}></div>
                      </div>
                    </div>
                  );
                })}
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

              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '8px', lineHeight: 1.45 }}>
                {getShapSummary()}
              </div>
            </div>
          );
        })()}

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
                <span style={{ fontSize: '0.74rem', color: 'var(--calm-text)', fontWeight: 700 }}>✓ {notesSavedMsg}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
