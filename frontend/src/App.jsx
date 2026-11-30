import React, { useState, useEffect } from 'react';
import './index.css';

/* ── Audio Soundscapes Mapping (same as HTML) ── */
const envAudioMap = {
  Pool: 'Pool water sound playing',
  Beach: 'Beach sound playing',
  BlueLagoon: 'Beach sound playing',
  NightSky: 'Sky sound playing',
  SunsetFire: 'Sky sound playing',
  Home: 'Birds chirping sound playing',
  MistyPines: 'Winter forest sound playing',
};

const tabTitles = {
  'tab-telemetry': 'Patient Biofeedback & AI Assessment',
  'tab-environments': 'Simulated Patient Scenarios & 360° VR Environments',
  'tab-personalized': 'Personalized Interventions — Patient Horizon & Memory Audio',
  'tab-audit': 'Clinical Telemetry Session Log & Audit Trail',
};

export default function App() {
  const [activeTab, setActiveTab] = useState('tab-telemetry');

  // Vitals
  const [spo2, setSpo2] = useState(98.0);
  const [hr, setHr] = useState(72);
  const [hrv, setHrv] = useState(65);

  // AI State
  const [comfortClass, setComfortClass] = useState('calm');
  const [confidence, setConfidence] = useState(0.984);
  const [activeSceneName, setActiveSceneName] = useState('Pool');
  const [activeDisplayName, setActiveDisplayName] = useState('Tranquil Pool');
  const [shapValues, setShapValues] = useState({ spo2: 28.7, hr: 34.8, hrv: 36.5 });
  const [safetyAlert, setSafetyAlert] = useState('');

  // Environments
  const [allEnvironments, setAllEnvironments] = useState({});

  // Memory Audio
  const [memoryAudioState, setMemoryAudioState] = useState({ active: false, filename: '', title: '', audio_url: '' });

  // Session Log
  const [sessionLog, setSessionLog] = useState([]);

  // Upload states
  const [uploadFeedback, setUploadFeedback] = useState('');
  const [uploadFeedbackType, setUploadFeedbackType] = useState('');
  const [audioFeedback, setAudioFeedback] = useState('');
  const [audioFeedbackType, setAudioFeedbackType] = useState('');

  // ── Load environments ──
  const loadEnvironments = async () => {
    try {
      const res = await fetch('/environments');
      const data = await res.json();
      setAllEnvironments(data.environments || {});
    } catch (err) {
      console.error('Could not load environments:', err);
    }
  };

  // ── Load memory audio state ──
  const loadMemoryAudioState = async () => {
    try {
      const res = await fetch('/memory-audio');
      if (res.ok) {
        const data = await res.json();
        setMemoryAudioState(data);
      }
    } catch (err) {
      console.error('Error loading memory audio state:', err);
    }
  };

  // ── Refresh session log ──
  const refreshLog = async () => {
    try {
      const res = await fetch('/session-log');
      const data = await res.json();
      setSessionLog((data.session_log || []).slice().reverse().slice(0, 15));
    } catch (err) {}
  };

  // ── Analyze vitals ──
  const analyze = async (s = spo2, h = hr, v = hrv) => {
    try {
      const res = await fetch('/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ spo2: parseFloat(s), hr: parseFloat(h), hrv: parseFloat(v) }),
      });
      if (!res.ok) {
        const err = await res.json();
        alert('Validation Error: ' + JSON.stringify(err.detail));
        return;
      }
      const data = await res.json();
      const envInfo = allEnvironments[data.scene] || {};

      setComfortClass(data.comfort_class);
      setConfidence(data.confidence);
      setActiveSceneName(data.scene);
      setActiveDisplayName(envInfo.display_name || data.scene);

      if (data.shap_explanation) {
        setShapValues({
          spo2: Math.abs(data.shap_explanation.spo2 || 0),
          hr: Math.abs(data.shap_explanation.hr || 0),
          hrv: Math.abs(data.shap_explanation.hrv || 0),
        });
      }

      if (data.safety_advisory) {
        setSafetyAlert(data.safety_advisory);
      } else {
        setSafetyAlert('');
      }

      refreshLog();
    } catch (err) {
      console.error('Inference request error:', err);
    }
  };

  // ── Load scenario preset ──
  const loadScenario = (s, h, v) => {
    setSpo2(s);
    setHr(h);
    setHrv(v);
    analyze(s, h, v);
  };

  const resetForm = () => loadScenario(98.0, 72, 65);

  // ── Stream environment ──
  const streamEnvironment = async (sceneName, cls, sceneFile, displayName) => {
    try {
      const res = await fetch('/active-environment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scene_name: sceneName, comfort_class: cls, scene_file: sceneFile, confidence: 1.0 }),
      });
      if (res.ok) {
        setActiveSceneName(sceneName);
        setActiveDisplayName(displayName || sceneName);
        setComfortClass(cls);
        setConfidence(1.0);
      }
    } catch (err) {
      console.error('Error setting active environment:', err);
    }
  };

  // ── Delete custom photo ──
  const deleteCustomPhoto = async (filename) => {
    if (!window.confirm(`Delete custom 360° photo "${filename}"?\nThis removes it from the VR headset and server.`)) return;
    try {
      const res = await fetch(`/custom-panorama/${encodeURIComponent(filename)}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json();
        alert('Delete Error: ' + (err.detail || 'Could not delete'));
        return;
      }
      const data = await res.json();
      if (data.reset_to_default) {
        setActiveSceneName('Pool');
        setActiveDisplayName('Tranquil Pool');
        setComfortClass('calm');
        setConfidence(0.98);
      }
      await loadEnvironments();
    } catch (err) {
      alert('Network error: ' + err.message);
    }
  };

  // ── Custom 360 photo upload ──
  const handleUpload = async (e) => {
    e.preventDefault();
    const form = e.target;
    const fileInput = form.elements['customFile'];
    const titleInput = form.elements['customTitle'];
    const classInput = form.elements['customComfortClass'];

    if (!fileInput.files.length) {
      alert('Please select a 360° image file (.jpg, .jpeg, .png, or .exr).');
      return;
    }

    const formData = new FormData();
    formData.append('file', fileInput.files[0]);
    formData.append('comfort_class', classInput.value);
    formData.append('title', titleInput.value);

    setUploadFeedback('Transmitting 360° file to backend...');
    setUploadFeedbackType('info');

    try {
      const res = await fetch('/upload-panorama', { method: 'POST', body: formData });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Upload failed');
      }
      const data = await res.json();
      setUploadFeedback(`✓ Uploaded! Now streaming "${data.display_name}" to VR headset.`);
      setUploadFeedbackType('success');
      await loadEnvironments();
      setActiveSceneName(data.scene_name);
      setActiveDisplayName(data.display_name);
      setComfortClass(data.comfort_class);
      setConfidence(1.0);
      fileInput.value = '';
      titleInput.value = '';
    } catch (err) {
      setUploadFeedback('Upload Error: ' + err.message);
      setUploadFeedbackType('error');
    }
  };

  // ── Memory audio upload ──
  const handleMemoryAudioUpload = async (e) => {
    e.preventDefault();
    const form = e.target;
    const fileInput = form.elements['memoryAudioFile'];
    const titleInput = form.elements['memoryAudioTitle'];

    if (!fileInput.files.length) {
      alert('Please select an audio file (.mp3, .wav, .ogg, or .m4a).');
      return;
    }

    const formData = new FormData();
    formData.append('file', fileInput.files[0]);
    formData.append('title', titleInput.value);

    setAudioFeedback('Transmitting memory audio to backend & VR...');
    setAudioFeedbackType('info');

    try {
      const res = await fetch('/upload-memory-audio', { method: 'POST', body: formData });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Upload failed');
      }
      const data = await res.json();
      setAudioFeedback(`✓ Uploaded! "${data.title}" is now playing with all scenarios.`);
      setAudioFeedbackType('success');
      setMemoryAudioState({ active: true, filename: data.filename, title: data.title, audio_url: data.audio_url });
      fileInput.value = '';
      titleInput.value = '';
    } catch (err) {
      setAudioFeedback('Upload Error: ' + err.message);
      setAudioFeedbackType('error');
    }
  };

  // ── Toggle memory audio ──
  const toggleMemoryAudio = async () => {
    const newActive = !memoryAudioState.active;
    try {
      const res = await fetch('/memory-audio/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: newActive }),
      });
      if (res.ok) {
        const data = await res.json();
        setMemoryAudioState((prev) => ({ ...prev, active: data.active }));
      }
    } catch (err) {
      alert('Error toggling memory audio: ' + err.message);
    }
  };

  // ── Delete memory audio ──
  const deleteMemoryAudio = async () => {
    if (!window.confirm('Delete this memory audio therapy track?\nStandard environment ambient sound will be restored.')) return;
    try {
      const res = await fetch('/memory-audio', { method: 'DELETE' });
      if (res.ok) {
        setMemoryAudioState({ active: false, filename: '', title: '', audio_url: '' });
        setAudioFeedback('Memory audio track deleted. Restored environment ambient sound.');
        setAudioFeedbackType('error');
        setTimeout(() => { setAudioFeedback(''); }, 4000);
      }
    } catch (err) {
      alert('Error deleting memory audio: ' + err.message);
    }
  };

  // ── Startup ──
  useEffect(() => {
    loadEnvironments().then(() => analyze());
    loadMemoryAudioState();
    const logInterval = setInterval(refreshLog, 4000);
    return () => clearInterval(logInterval);
  }, []);

  // ── Compute SHAP summary text ──
  const getShapSummary = () => {
    let topFeature = 'HRV';
    let maxVal = shapValues.hrv;
    if (shapValues.spo2 > maxVal) { topFeature = 'SpO\u2082 Saturation'; maxVal = shapValues.spo2; }
    if (shapValues.hr > maxVal) { topFeature = 'Heart Rate'; maxVal = shapValues.hr; }
    const driverNotes = {
      calm: 'reflects balanced parasympathetic relaxation tone.',
      adjust: 'triggered sensory recalibration threshold.',
      support: 'detected significant physiological load requiring quiet grounding refuge.',
    };
    return `Primary physiological driver: ${topFeature} (${maxVal.toFixed(1)}%) ${driverNotes[comfortClass] || 'influenced AI classification.'}`;
  };

  // ── Audio status text ──
  const getAudioStatusText = () => {
    if (memoryAudioState && memoryAudioState.active && memoryAudioState.title) {
      return `Memory Audio Therapy: ${memoryAudioState.title} (Playing with scenario)`;
    }
    return envAudioMap[activeSceneName] || '';
  };

  // ── Tier label ──
  const tierMap = { calm: 'Tier 1: Relaxation', adjust: 'Tier 2: Recalibration', support: 'Tier 3: Refuge' };

  // ── Group environments by comfort class ──
  const envByClass = { calm: [], adjust: [], support: [] };
  Object.entries(allEnvironments).forEach(([key, env]) => {
    const cls = env.comfort_class;
    if (envByClass[cls]) envByClass[cls].push({ key, ...env });
  });

  return (
    <div className="app-container">
      <div className="app-layout">
        {/* ── Left Navigation Sidebar ── */}
        <aside className="sidebar">
          <div className="sidebar-brand">
            <div className="cross-icon">✚</div>
            <div>
              <div className="brand-title">VitaVerse</div>
              <div className="brand-sub">Clinical VR Console</div>
            </div>
          </div>

          <nav className="sidebar-nav">
            <button className={`nav-tab ${activeTab === 'tab-telemetry' ? 'active' : ''}`} onClick={() => setActiveTab('tab-telemetry')}>
              <span className="nav-icon">📊</span>
              <div className="nav-text">
                <span className="nav-title">Telemetry &amp; AI</span>
                <span className="nav-sub">Biofeedback &amp; SHAP</span>
              </div>
            </button>
            <button className={`nav-tab ${activeTab === 'tab-environments' ? 'active' : ''}`} onClick={() => setActiveTab('tab-environments')}>
              <span className="nav-icon">🌐</span>
              <div className="nav-text">
                <span className="nav-title">Scenarios &amp; VR</span>
                <span className="nav-sub">Profiles &amp; 360° Scenes</span>
              </div>
            </button>
            <button className={`nav-tab ${activeTab === 'tab-personalized' ? 'active' : ''}`} onClick={() => setActiveTab('tab-personalized')}>
              <span className="nav-icon">🌄</span>
              <div className="nav-text">
                <span className="nav-title">Personalized Therapy</span>
                <span className="nav-sub">Custom 360° &amp; Audio</span>
              </div>
            </button>
            <button className={`nav-tab ${activeTab === 'tab-audit' ? 'active' : ''}`} onClick={() => setActiveTab('tab-audit')}>
              <span className="nav-icon">📋</span>
              <div className="nav-text">
                <span className="nav-title">Session Audit Log</span>
                <span className="nav-sub">Real-Time Audit Trail</span>
              </div>
            </button>
          </nav>

          <div className="sidebar-footer">
            <div className="meta-pill status-live" style={{ width: '100%', justifyContent: 'center' }}>
              <span className="live-pulse"></span>
              <span>VR Sync: ~1.2s</span>
            </div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', textAlign: 'center', marginTop: '8px' }}>
              Palliative Dual-Screen Protocol
            </div>
          </div>
        </aside>

        {/* ── Main Content Area ── */}
        <main className="main-content">

          {/* ── Hospital Telemetry Header ── */}
          <header className="hospital-header">
            <div className="hospital-brand">
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div className="header-tab-title">{tabTitles[activeTab]}</div>
                <div className="header-tab-sub">Closed-Loop VR Palliative Care Biofeedback System</div>
              </div>
            </div>
            <div className="meta-pills">
              <div className="meta-pill">Patient: <strong>#VV-4029</strong></div>
              <div className="meta-pill">Unit: <strong>Palliative Care VR-3</strong></div>
              <div className="meta-pill" style={{ borderColor: 'rgba(56,189,248,0.35)' }}>
                <strong style={{ color: '#38bdf8' }}>VR Stream:</strong>{' '}
                <span style={{ color: '#e2e8f0', fontWeight: 700 }}>{activeDisplayName}</span>
              </div>
              <div className="meta-pill status-live">
                <span className="live-pulse"></span>
                <span>Unity VR Synced</span>
              </div>
            </div>
          </header>

          {/* ═══ Tab 1: Patient Biofeedback Telemetry + AI Comfort Assessment & SHAP Attribution ═══ */}
          <section className={`tab-panel ${activeTab === 'tab-telemetry' ? 'active' : ''}`}>
            <div className="panel-grid-2col">

              {/* Left Card: Patient Biofeedback Telemetry */}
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
                      <span className="o2-live-icon" title="Live Oxygen Saturation">💧</span>
                    </div>
                    <span className="vital-norm">Normal: 95 – 100%</span>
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
                      <span className="heart-beat-icon" style={{ '--pulse-speed': `${(60 / Math.max(30, hr)).toFixed(2)}s` }} title="Live Heartbeat Pulse">❤️</span>
                    </div>
                    <span className="vital-norm">Resting: 60 – 100 bpm</span>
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
                      <span className="hrv-live-icon" title="Autonomic Tone Rhythm">⚡</span>
                    </div>
                    <span className="vital-norm">Autonomic Tone</span>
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

                {/* Safety Alert */}
                {safetyAlert && <div className="safety-banner">{safetyAlert}</div>}
              </div>

              {/* Right Column: AI Comfort Assessment + SHAP Attribution */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

                {/* Comfort Classification State */}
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
                        <div style={{ fontSize: '0.75rem', color: '#38bdf8', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 500 }}>
                          <span>🔊</span> <span>{getAudioStatusText()}</span>
                        </div>
                      )}
                    </div>
                    <span className="headset-tag">● Live In Headset</span>
                  </div>
                </div>

                {/* SHAP Feature Attribution */}
                <div className="card">
                  <div className="card-head">
                    <span className="card-title">Explainable AI (SHAP Attribution)</span>
                    <span className="card-tag">Model Drivers</span>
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

                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '10px', lineHeight: 1.4 }}>
                    {getShapSummary()}
                  </div>
                </div>
              </div>

            </div>
          </section>

          {/* ═══ Tab 2: Simulated Patient Profiles & Clinical 360° VR Therapeutic Environments ═══ */}
          <section className={`tab-panel ${activeTab === 'tab-environments' ? 'active' : ''}`}>
            {/* Simulated Patient Profiles */}
            <div className="card">
              <div className="card-head">
                <span className="card-title">Simulated Patient Profiles</span>
                <span className="card-tag">1-Click Clinical Presets</span>
              </div>
              <div className="scenario-grid-3col">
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

            {/* 360° VR Therapeutic Environments */}
            <div className="card">
              <div className="card-head" style={{ marginBottom: '6px' }}>
                <span className="card-title">Clinical 360° VR Therapeutic Environments</span>
                <span className="card-tag">Dual-Screen Remote Override</span>
              </div>

              {/* Tier 1: Calm */}
              <div className="tier-header"><span style={{ color: '#10b981' }}>●</span> Tier 1: Deep Relaxation (Parasympathetic Stabilization)</div>
              <div className="env-grid">
                {envByClass.calm.map((env) => (
                  <EnvCard key={env.key} env={env} activeSceneName={activeSceneName} memoryAudioState={memoryAudioState} onStream={streamEnvironment} onDelete={deleteCustomPhoto} />
                ))}
              </div>

              {/* Tier 2: Adjust */}
              <div className="tier-header"><span style={{ color: '#f59e0b' }}>●</span> Tier 2: Sensory Recalibration (Mild Restlessness)</div>
              <div className="env-grid">
                {envByClass.adjust.map((env) => (
                  <EnvCard key={env.key} env={env} activeSceneName={activeSceneName} memoryAudioState={memoryAudioState} onStream={streamEnvironment} onDelete={deleteCustomPhoto} />
                ))}
              </div>

              {/* Tier 3: Support */}
              <div className="tier-header"><span style={{ color: '#8b5cf6' }}>●</span> Tier 3: Grounded Sanctuary (High Stress Support)</div>
              <div className="env-grid">
                {envByClass.support.map((env) => (
                  <EnvCard key={env.key} env={env} activeSceneName={activeSceneName} memoryAudioState={memoryAudioState} onStream={streamEnvironment} onDelete={deleteCustomPhoto} />
                ))}
              </div>
            </div>
          </section>

          {/* ═══ Tab 3: Upload Custom 360° Photo & Memory Audio Therapy ═══ */}
          <section className={`tab-panel ${activeTab === 'tab-personalized' ? 'active' : ''}`}>
            <div className="panel-grid-2col">

              {/* Custom 360° Photo Upload Card */}
              <div className="card">
                <div className="card-head">
                  <span className="card-title">Upload Custom 360° Photo</span>
                  <span className="card-tag">Patient Horizon</span>
                </div>
                <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                  <div>
                    <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>
                      360° Panorama File (.jpg, .png, .exr):
                    </label>
                    <input type="file" name="customFile" accept=".jpg,.jpeg,.png,.exr" required
                      style={{ fontSize: '0.74rem', color: '#cbd5e1', width: '100%', padding: '6px', background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: '5px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>
                      Environment Label:
                    </label>
                    <input type="text" name="customTitle" placeholder="e.g. Patient's Garden / Childhood Veranda"
                      style={{ fontSize: '0.75rem', color: '#fff', width: '100%', padding: '7px 9px', background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: '5px', outline: 'none' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>
                      Therapeutic Comfort Tier:
                    </label>
                    <select name="customComfortClass"
                      style={{ fontSize: '0.75rem', color: '#f1f5f9', width: '100%', padding: '7px 9px', background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: '5px', outline: 'none' }}>
                      <option value="calm">🟢 Tier 1: Calm / Relaxation</option>
                      <option value="adjust">🟡 Tier 2: Adjust / Recalibration</option>
                      <option value="support">🟣 Tier 3: Support / Grounded Refuge</option>
                    </select>
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ marginTop: '4px' }}>Upload &amp; Stream to VR Headset ▶</button>
                  {uploadFeedback && (
                    <div style={{
                      fontSize: '0.72rem', fontWeight: 600, padding: '7px 9px', borderRadius: '4px', textAlign: 'center',
                      background: uploadFeedbackType === 'success' ? 'rgba(16, 185, 129, 0.2)' : uploadFeedbackType === 'error' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(2, 132, 199, 0.2)',
                      color: uploadFeedbackType === 'success' ? '#34d399' : uploadFeedbackType === 'error' ? '#fca5a5' : '#38bdf8',
                    }}>{uploadFeedback}</div>
                  )}
                </form>
              </div>

              {/* Memory Audio Therapy Card */}
              <div className="card">
                <div className="card-head">
                  <span className="card-title">Memory Audio Therapy</span>
                  <span className="card-tag" style={{ background: 'rgba(217,70,239,0.15)', color: '#e879f9', borderColor: 'rgba(217,70,239,0.3)' }}>Reminiscence Audio</span>
                </div>
                <div style={{ fontSize: '0.71rem', color: 'var(--text-muted)', lineHeight: 1.35, marginBottom: '8px' }}>
                  Upload a patient's personal voice recording, prayer, or calming music. When enabled, it plays with every scenario regardless of environment.
                </div>

                <form onSubmit={handleMemoryAudioUpload} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div>
                    <label style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '3px', textTransform: 'uppercase' }}>
                      Audio File (.mp3, .wav, .m4a):
                    </label>
                    <input type="file" name="memoryAudioFile" accept=".mp3,.wav,.ogg,.m4a" required
                      style={{ fontSize: '0.73rem', color: '#cbd5e1', width: '100%', padding: '5px', background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: '5px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '3px', textTransform: 'uppercase' }}>
                      Track Label / Description:
                    </label>
                    <input type="text" name="memoryAudioTitle" placeholder="e.g. Family Voice / Calming Hymn"
                      style={{ fontSize: '0.73rem', color: '#fff', width: '100%', padding: '6px 8px', background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: '5px', outline: 'none' }} />
                  </div>
                  <button type="submit" className="btn" style={{ background: '#a21caf', borderColor: '#c026d3', color: '#fff', fontSize: '0.74rem', padding: '8px', marginTop: '2px' }}>
                    ♫ Upload &amp; Play Memory Audio
                  </button>
                </form>

                {/* Active Track Box */}
                {memoryAudioState.filename && (
                  <div style={{ marginTop: '10px', padding: '9px', background: 'rgba(162,28,175,0.12)', border: '1px solid rgba(192,38,211,0.3)', borderRadius: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '1.1rem' }}>🎧</span>
                        <div>
                          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#f0abfc' }}>{memoryAudioState.title || memoryAudioState.filename}</div>
                          <div style={{ fontSize: '0.67rem', color: '#d8b4fe' }}>
                            {memoryAudioState.active ? 'Playing across all environments' : 'Muted — standard environment sounds playing'}
                          </div>
                        </div>
                      </div>
                      <span style={{
                        fontSize: '0.65rem', padding: '2px 6px', borderRadius: '10px', fontWeight: 700,
                        background: memoryAudioState.active ? 'rgba(34,197,94,0.2)' : 'rgba(148,163,184,0.2)',
                        color: memoryAudioState.active ? '#4ade80' : '#94a3b8',
                        border: `1px solid ${memoryAudioState.active ? 'rgba(34,197,94,0.4)' : 'rgba(148,163,184,0.4)'}`,
                      }}>{memoryAudioState.active ? 'PLAYING' : 'MUTED'}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                      <button type="button" onClick={toggleMemoryAudio}
                        style={{ flex: 1, fontSize: '0.72rem', padding: '5px 8px', borderRadius: '4px', fontWeight: 600, cursor: 'pointer', background: '#334155', color: '#fff', border: '1px solid #475569' }}>
                        {memoryAudioState.active ? '⏸ Mute Memory Audio' : '▶ Play Memory Audio'}
                      </button>
                      <button type="button" onClick={deleteMemoryAudio}
                        style={{ fontSize: '0.72rem', padding: '5px 8px', borderRadius: '4px', fontWeight: 600, cursor: 'pointer', background: 'rgba(239,68,68,0.15)', color: '#f87171', border: '1px solid rgba(239,68,68,0.35)' }} title="Delete memory audio track">
                        ✕ Delete
                      </button>
                    </div>
                  </div>
                )}

                {audioFeedback && (
                  <div style={{
                    fontSize: '0.72rem', fontWeight: 600, padding: '6px 8px', borderRadius: '4px', textAlign: 'center', marginTop: '6px',
                    background: audioFeedbackType === 'success' ? 'rgba(16, 185, 129, 0.2)' : audioFeedbackType === 'error' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(162, 28, 175, 0.2)',
                    color: audioFeedbackType === 'success' ? '#34d399' : audioFeedbackType === 'error' ? '#fca5a5' : '#e879f9',
                  }}>{audioFeedback}</div>
                )}
              </div>

            </div>
          </section>

          {/* ═══ Tab 4: Clinical Telemetry Session Log ═══ */}
          <section className={`tab-panel ${activeTab === 'tab-audit' ? 'active' : ''}`}>
            <div className="log-card">
              <div className="card-head" style={{ marginBottom: '8px', paddingBottom: '6px' }}>
                <span className="card-title">Clinical Telemetry Session Log</span>
                <span className="card-tag">Real-Time Audit Trail</span>
              </div>
              <table className="log-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Time</th>
                    <th>SpO₂</th>
                    <th>Pulse (HR)</th>
                    <th>HRV</th>
                    <th>Classification</th>
                    <th>Therapeutic Environment</th>
                    <th>Confidence</th>
                    <th>Primary SHAP Driver</th>
                  </tr>
                </thead>
                <tbody>
                  {sessionLog.length === 0 ? (
                    <tr>
                      <td colSpan="9" style={{ textAlign: 'center', color: 'var(--text-dim)', padding: '14px' }}>
                        No session events recorded yet. Click "Analyze &amp; Stream to VR" to record.
                      </td>
                    </tr>
                  ) : (
                    sessionLog.map((entry, idx) => {
                      const badgeCls = { calm: 'sc-calm', adjust: 'sc-adjust', support: 'sc-support' };
                      const bCls = badgeCls[entry.comfort_class] || 'sc-calm';
                      const entryDate = entry.date || (entry.timestamp ? entry.timestamp.split('T')[0] : new Date().toISOString().split('T')[0]);
                      return (
                        <tr key={idx}>
                          <td style={{ color: '#94a3b8', fontWeight: 600, fontFamily: 'monospace', fontSize: '0.75rem' }}>{entryDate}</td>
                          <td style={{ color: '#cbd5e1', fontWeight: 700, fontFamily: 'monospace', fontSize: '0.75rem' }}>{entry.time}</td>
                          <td><strong style={{ color: '#38bdf8' }}>{entry.spo2}%</strong></td>
                          <td><strong style={{ color: '#fb7185' }}>{entry.hr} bpm</strong></td>
                          <td><strong style={{ color: '#34d399' }}>{entry.hrv} ms</strong></td>
                          <td><span className={`log-badge ${bCls}`}>{entry.comfort_class.toUpperCase()}</span></td>
                          <td style={{ fontWeight: 600, color: '#f1f5f9' }}>{entry.scene}</td>
                          <td>{entry.confidence}</td>
                          <td style={{ color: '#38bdf8', fontWeight: 600 }}>{entry.shap_top?.toUpperCase()}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

        </main>
      </div>
    </div>
  );
}

/* ── Environment Card Sub-Component ── */
function EnvCard({ env, activeSceneName, memoryAudioState, onStream, onDelete }) {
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
          <div style={{ fontSize: '0.72rem', color: '#38bdf8', marginTop: '5px', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600, background: 'rgba(56,189,248,0.12)', padding: '2px 7px', borderRadius: '4px', border: '1px solid rgba(56,189,248,0.25)' }}>
            <span>🔊</span> <span>{audioText}</span>
          </div>
        )}
      </div>
      <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
        <button className={`env-btn ${isActive ? 'active-streaming' : ''}`} style={{ flex: 1 }}
          onClick={() => onStream(env.key, cls, env.file, env.display_name)}>
          {isActive ? '● Streaming In VR' : '▶ Stream to VR'}
        </button>
        {isCustom && (
          <button className="env-delete-btn" title="Delete custom uploaded photo"
            onClick={(e) => { e.stopPropagation(); onDelete(env.key); }}>
            ✕ Delete
          </button>
        )}
      </div>
    </div>
  );
}
