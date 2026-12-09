import React, { useState } from 'react';
import { AudioSpeakerIcon } from './MedicalIcons';

const envAudioMap = {
  Pool: 'Pool water sound playing',
  Beach: 'Beach sound playing',
  BlueLagoon: 'Beach sound playing',
  NightSky: 'Sky sound playing',
  SunsetFire: 'Sky sound playing',
  Home: 'Birds chirping sound playing',
  MistyPines: 'Winter forest sound playing',
};

function Panorama360Preview({ previewEnv }) {
  const [panPx, setPanPx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [startX, setStartX] = useState(0);

  if (!previewEnv) return null;
  const file = previewEnv.file || '';
  const isCustom = previewEnv.key?.startsWith('custom_') || file.startsWith('custom_');
  const isExr = /\.exr$/i.test(file);

  const imgUrl = isCustom
    ? `/static/uploads/${file}`
    : isExr
      ? `/static/previews/${file.replace(/\.exr$/i, '.jpg')}`
      : `/panoramas/${file}`;

  const compassDeg = Math.round(((((-panPx) / 4) % 360) + 360) % 360);

  return (
    <div className="card">
      <div className="card-head" style={{ marginBottom: '8px' }}>
        <span className="card-title">360° Browser Panorama Preview — {previewEnv.display_name}</span>
        <span className="card-tag">Drag to Pan 360° · {compassDeg}°</span>
      </div>
      <div
        className="pano-preview-box"
        style={{
          backgroundImage: `url(${imgUrl})`,
          backgroundPosition: `${panPx}px 50%`,
        }}
        onMouseDown={(e) => {
          e.preventDefault();
          setDragging(true);
          setStartX(e.clientX);
        }}
        onMouseUp={() => setDragging(false)}
        onMouseLeave={() => setDragging(false)}
        onMouseMove={(e) => {
          if (!dragging) return;
          const dx = e.clientX - startX;
          setStartX(e.clientX);
          setPanPx((p) => p + dx * 1.4);
        }}
        onTouchStart={(e) => {
          setDragging(true);
          setStartX(e.touches[0].clientX);
        }}
        onTouchEnd={() => setDragging(false)}
        onTouchMove={(e) => {
          if (!dragging) return;
          const dx = e.touches[0].clientX - startX;
          setStartX(e.touches[0].clientX);
          setPanPx((p) => p + dx * 1.4);
        }}
      >
        <div className="pano-overlay">
          <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>{previewEnv.emoji} {previewEnv.display_name}</div>
          <div style={{ fontSize: '0.74rem', color: '#cbd5e1' }}>
            {previewEnv.description} · Click and drag horizontally to pan 360°
          </div>
        </div>
      </div>
    </div>
  );
}

function EnvCard({ env, activeSceneName, memoryAudioState, onStream, onDelete, onPreview }) {
  const isActive = env.key === activeSceneName;
  const cls = env.comfort_class;
  const isCustom = env.key.startsWith('custom_') || (env.file && env.file.startsWith('custom_'));

  const audioText = envAudioMap[env.key];
  const showSound = isActive && audioText && !(memoryAudioState && memoryAudioState.active && memoryAudioState.title);

  return (
    <div className={`env-card ${isActive ? 'active-' + cls : ''}`}>
      <div>
        <div className="env-top-line">
          <div className="env-title-group">
            <span className="env-emoji">{env.emoji || '🌿'}</span>
            <span className="env-name">{env.display_name}</span>
          </div>
          <span className={`env-class-pill pill-${cls}`}>{cls.toUpperCase()}</span>
        </div>
        <div className="env-desc">{env.description}</div>
        {showSound && (
          <div style={{ fontSize: '0.74rem', color: 'var(--accent-bright)', marginTop: '6px', display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600, background: 'var(--accent-soft)', padding: '3px 8px', borderRadius: '5px', border: '1px solid var(--accent-border)' }}>
            <AudioSpeakerIcon /> <span>{audioText}</span>
          </div>
        )}
      </div>
      <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
        <button className={`env-btn ${isActive ? 'active-streaming' : ''}`} style={{ flex: 1 }}
          onClick={() => onStream(env.key, cls, env.file, env.display_name)}>
          {isActive ? '● Streaming In VR' : '▶ Stream to VR'}
        </button>
        <button className="env-preview-btn" title="Preview in browser" onClick={() => onPreview(env)}>
          👁 Preview
        </button>
        {isCustom && (
          <button className="env-delete-btn" title="Delete custom uploaded photo"
            onClick={(e) => { e.stopPropagation(); onDelete(env.key); }}>
            ✕
          </button>
        )}
      </div>
    </div>
  );
}

export default function ScenariosTab({
  loadScenario,
  envByClass,
  allEnvironments,
  activeSceneName,
  memoryAudioState,
  streamEnvironment,
  deleteCustomPhoto,
  effectivenessList,
  onResetEffectiveness,
}) {
  const [previewKey, setPreviewKey] = useState(null);
  const previewEnv = (previewKey && allEnvironments[previewKey])
    ? { key: previewKey, ...allEnvironments[previewKey] }
    : (allEnvironments[activeSceneName] ? { key: activeSceneName, ...allEnvironments[activeSceneName] } : null);

  return (
    <>
      <div className="panel-grid-2col">
        {/* Simulated Patient Profiles */}
        <div className="card">
          <div className="card-head">
            <span className="card-title">Simulated Patient Profiles</span>
            <span className="card-tag">1-Click Clinical Presets</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button className="scenario-btn" onClick={() => loadScenario(98, 68, 75)}>
              <div className="sc-info">
                <strong>Scenario 1: Stable &amp; Relaxed</strong>
                <span>SpO₂ 98.0% · HR 68 bpm · HRV 75 ms</span>
              </div>
              <span className="sc-tag sc-calm">CALM</span>
            </button>
            <button className="scenario-btn" onClick={() => loadScenario(94.5, 88, 38)}>
              <div className="sc-info">
                <strong>Scenario 2: Mild Autonomic Fluctuation</strong>
                <span>SpO₂ 94.5% · HR 88 bpm · HRV 38 ms</span>
              </div>
              <span className="sc-tag sc-adjust">ADJUST</span>
            </button>
            <button className="scenario-btn" onClick={() => loadScenario(90, 112, 19)}>
              <div className="sc-info">
                <strong>Scenario 3: Elevated Stress / Distress</strong>
                <span>SpO₂ 90.0% · HR 112 bpm · HRV 19 ms</span>
              </div>
              <span className="sc-tag sc-support">SUPPORT</span>
            </button>
          </div>
        </div>

        {/* Before vs After VR Effectiveness Ranking */}
        <div className="card">
          <div className="card-head">
            <span className="card-title">Before vs. After VR Effectiveness</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {onResetEffectiveness && (
                <button
                  type="button"
                  className="env-delete-btn"
                  style={{ padding: '4px 10px', fontSize: '0.72rem', fontWeight: 700 }}
                  disabled={!effectivenessList || effectivenessList.length === 0}
                  onClick={onResetEffectiveness}
                  title="Reset Before vs. After VR effectiveness scores for this patient"
                >
                  ↺ Reset
                </button>
              )}
              <span className="card-tag">Per-Patient Scene Ranking</span>
            </div>
          </div>
          {(!effectivenessList || effectivenessList.length === 0) ? (
            <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)', padding: '12px 0' }}>
              Record 2+ vital assessments across scenes to rank which environments calm this patient best.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {effectivenessList.slice(0, 4).map((item, idx) => {
                const score = Math.max(0, Math.min(100, Number(item.effectiveness_score || 0)));
                const hrDelta = Number(item.avg_hr_delta || 0);
                const hrvDelta = Number(item.avg_hrv_delta || 0);
                const barColor = score >= 70 ? '#059669' : score >= 45 ? '#0284c7' : '#d97706';
                const tierBadge = score >= 70 ? 'Best Calming' : score >= 45 ? 'Helpful' : 'Mild';
                return (
                  <div key={item.scene} className="eff-row-card">
                    <div className="eff-row-top">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span className="eff-rank-badge">#{idx + 1}</span>
                        <strong style={{ color: 'var(--text-main)', fontSize: '0.86rem' }}>{item.scene}</strong>
                        <span className="eff-tier-mini" style={{ color: barColor, borderColor: `${barColor}55` }}>
                          {tierBadge}
                        </span>
                      </div>
                      <span className="eff-score-pill" style={{ color: barColor, borderColor: `${barColor}66`, background: `${barColor}18` }}>
                        {score}/100
                      </span>
                    </div>
                    <div className="eff-bar-track">
                      <div className="eff-bar-fill" style={{ width: `${score}%`, background: barColor }} />
                    </div>
                    <div className="eff-metrics-line">
                      <span style={{ color: hrDelta <= 0 ? 'var(--calm-text)' : 'var(--adjust-text)' }}>
                        Pulse: {hrDelta <= 0 ? `↓ ${Math.abs(hrDelta)} bpm slower` : `↑ +${hrDelta} bpm`}
                      </span>
                      <span style={{ color: hrvDelta >= 0 ? 'var(--calm-text)' : 'var(--adjust-text)' }}>
                        Relaxation (HRV): {hrvDelta >= 0 ? `↑ +${hrvDelta} ms calmer` : `↓ ${hrvDelta} ms`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 360° Browser Panorama Preview */}
      <Panorama360Preview previewEnv={previewEnv} />

      {/* 360° VR Therapeutic Environments */}
      <div className="card">
        <div className="card-head" style={{ marginBottom: '6px' }}>
          <span className="card-title">Clinical 360° VR Therapeutic Environments</span>
          <span className="card-tag">Dual-Screen Remote Override</span>
        </div>

        <div className="tier-header"><span style={{ color: '#10b981' }}>●</span> Tier 1: Deep Relaxation (Parasympathetic Stabilization)</div>
        <div className="env-grid">
          {envByClass.calm.map((env) => (
            <EnvCard key={env.key} env={env} activeSceneName={activeSceneName} memoryAudioState={memoryAudioState} onStream={streamEnvironment} onDelete={deleteCustomPhoto} onPreview={(e) => setPreviewKey(e.key)} />
          ))}
        </div>

        <div className="tier-header"><span style={{ color: '#f59e0b' }}>●</span> Tier 2: Sensory Recalibration (Mild Restlessness)</div>
        <div className="env-grid">
          {envByClass.adjust.map((env) => (
            <EnvCard key={env.key} env={env} activeSceneName={activeSceneName} memoryAudioState={memoryAudioState} onStream={streamEnvironment} onDelete={deleteCustomPhoto} onPreview={(e) => setPreviewKey(e.key)} />
          ))}
        </div>

        <div className="tier-header"><span style={{ color: '#8b5cf6' }}>●</span> Tier 3: Grounded Sanctuary (High Stress Support)</div>
        <div className="env-grid">
          {envByClass.support.map((env) => (
            <EnvCard key={env.key} env={env} activeSceneName={activeSceneName} memoryAudioState={memoryAudioState} onStream={streamEnvironment} onDelete={deleteCustomPhoto} onPreview={(e) => setPreviewKey(e.key)} />
          ))}
        </div>
      </div>
    </>
  );
}
