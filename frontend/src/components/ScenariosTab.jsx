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
  const [panX, setPanX] = useState(50);
  const [dragging, setDragging] = useState(false);
  const [startX, setStartX] = useState(0);

  if (!previewEnv) return null;
  const isCustom = previewEnv.key?.startsWith('custom_') || previewEnv.file?.startsWith('custom_');
  const isWebImage = /\.(jpg|jpeg|png)$/i.test(previewEnv.file || '');
  const imgUrl = isCustom ? `/static/uploads/${previewEnv.file}` : `/panoramas/${previewEnv.file}`;

  const fallbackGradients = {
    BlueLagoon: 'linear-gradient(90deg, #0c4a6e 0%, #0284c7 30%, #2dd4bf 55%, #0369a1 80%, #0c4a6e 100%)',
    MistyPines: 'linear-gradient(90deg, #064e3b 0%, #1e293b 35%, #10b981 60%, #0f172a 85%, #064e3b 100%)',
    NightSky: 'linear-gradient(90deg, #020617 0%, #1e1b4b 35%, #312e81 55%, #0f172a 80%, #020617 100%)',
    SunsetFire: 'linear-gradient(90deg, #451a03 0%, #ea580c 30%, #f59e0b 55%, #7c2d12 80%, #451a03 100%)',
    calm: 'linear-gradient(90deg, #0c4a6e 0%, #0284c7 50%, #0c4a6e 100%)',
    adjust: 'linear-gradient(90deg, #78350f 0%, #d97706 50%, #78350f 100%)',
    support: 'linear-gradient(90deg, #1e1b4b 0%, #4c1d95 50%, #1e1b4b 100%)',
  };

  const bgStyle = isWebImage
    ? { backgroundImage: `url(${imgUrl})`, backgroundPosition: `${panX}% 50%` }
    : {
        backgroundImage: fallbackGradients[previewEnv.key] || fallbackGradients[previewEnv.comfort_class] || fallbackGradients.calm,
        backgroundPosition: `${panX}% 50%`,
      };

  return (
    <div className="card">
      <div className="card-head" style={{ marginBottom: '8px' }}>
        <span className="card-title">360° Browser Panorama Preview — {previewEnv.display_name}</span>
        <span className="card-tag">Drag to Pan · {Math.round((panX / 100) * 360)}°</span>
      </div>
      <div
        className="pano-preview-box"
        style={bgStyle}
        onMouseDown={(e) => { setDragging(true); setStartX(e.clientX); }}
        onMouseUp={() => setDragging(false)}
        onMouseLeave={() => setDragging(false)}
        onMouseMove={(e) => {
          if (!dragging) return;
          const dx = e.clientX - startX;
          setStartX(e.clientX);
          setPanX((p) => (p - dx * 0.25 + 100) % 100);
        }}
        onTouchStart={(e) => { setDragging(true); setStartX(e.touches[0].clientX); }}
        onTouchEnd={() => setDragging(false)}
        onTouchMove={(e) => {
          if (!dragging) return;
          const dx = e.touches[0].clientX - startX;
          setStartX(e.touches[0].clientX);
          setPanX((p) => (p - dx * 0.25 + 100) % 100);
        }}
      >
        <div className="pano-overlay">
          <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>{previewEnv.emoji} {previewEnv.display_name}</div>
          <div style={{ fontSize: '0.74rem', color: '#cbd5e1' }}>
            {previewEnv.description} {isWebImage ? '(Live 360° Texture)' : `(HDR .exr — rendered natively in Unity VR)`}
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
          <div style={{ fontSize: '0.74rem', color: '#38bdf8', marginTop: '6px', display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600, background: 'rgba(56,189,248,0.12)', padding: '3px 8px', borderRadius: '5px', border: '1px solid rgba(56,189,248,0.25)' }}>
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
            <span className="card-tag">Per-Patient Scene Ranking</span>
          </div>
          {(!effectivenessList || effectivenessList.length === 0) ? (
            <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)', padding: '12px 0' }}>
              Record 2+ vital assessments across scenes to rank which environments calm this patient best.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {effectivenessList.slice(0, 4).map((item, idx) => (
                <div key={item.scene} className="eff-row">
                  <div>
                    <strong style={{ color: '#f8fafc', fontSize: '0.84rem' }}>#{idx + 1} {item.scene}</strong>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      Avg ΔHR: {item.avg_hr_delta > 0 ? `+${item.avg_hr_delta}` : item.avg_hr_delta} bpm ·
                      Avg ΔHRV: {item.avg_hrv_delta > 0 ? `+${item.avg_hrv_delta}` : item.avg_hrv_delta} ms
                    </div>
                  </div>
                  <span className="eff-score-pill">{item.effectiveness_score}/100</span>
                </div>
              ))}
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
