import React, { useState, useEffect, useRef } from 'react';
import './index.css';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import ToastAlert, { playClinicalChime } from './components/ToastAlert';
import TelemetryTab from './components/TelemetryTab';
import ScenariosTab from './components/ScenariosTab';
import PersonalizedTab from './components/PersonalizedTab';
import AuditLogTab from './components/AuditLogTab';
import WorldExplorerTab from './components/WorldExplorerTab';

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
  'tab-worldgen': 'AI Map & 360° World Explorer — Voice-to-VR Location',
};

export default function App() {
  const [activeTab, setActiveTab] = useState('tab-telemetry');
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('vitaverse-theme') || 'light';
    } catch (e) {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('vitaverse-theme', theme);
    } catch (e) {}
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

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
  const [shapWaterfall, setShapWaterfall] = useState([]);
  const [temporalSummary, setTemporalSummary] = useState(null);
  const [safetyAlert, setSafetyAlert] = useState('');

  // Environments & Effectiveness
  const [allEnvironments, setAllEnvironments] = useState({});
  const [effectivenessList, setEffectivenessList] = useState([]);

  // Memory Audio
  const [memoryAudioState, setMemoryAudioState] = useState({ active: false, filename: '', title: '', audio_url: '' });

  // Session Log
  const [sessionLog, setSessionLog] = useState([]);

  // Multi-Patient Roster (PostgreSQL)
  const [patients, setPatients] = useState([]);
  const [activePatient, setActivePatient] = useState({
    patient_code: '#VV-4029',
    name: 'Palliative Care Patient',
    ward: 'Palliative Care VR-3',
    comfort_preferences: 'Prefers tranquil water & nature scenes; gentle ambient audio.',
    clinical_notes: '',
    baseline_spo2: 98.0,
    baseline_hr: 72.0,
    baseline_hrv: 65.0,
  });
  const [notesDraft, setNotesDraft] = useState('');
  const [prefsDraft, setPrefsDraft] = useState('');
  const [baseSpo2Draft, setBaseSpo2Draft] = useState(98.0);
  const [baseHrDraft, setBaseHrDraft] = useState(72.0);
  const [baseHrvDraft, setBaseHrvDraft] = useState(65.0);
  const [notesSavedMsg, setNotesSavedMsg] = useState('');
  const [showAddPatient, setShowAddPatient] = useState(false);

  // WebSocket & Toast Alert
  const [wsConnected, setWsConnected] = useState(false);
  const [toast, setToast] = useState(null);
  const [chimeEnabled, setChimeEnabled] = useState(true);
  const chimeRef = useRef(chimeEnabled);
  chimeRef.current = chimeEnabled;

  // Upload states
  const [uploadFeedback, setUploadFeedback] = useState('');
  const [uploadFeedbackType, setUploadFeedbackType] = useState('');
  const [audioFeedback, setAudioFeedback] = useState('');
  const [audioFeedbackType, setAudioFeedbackType] = useState('');

  const showToast = (title, message, type = 'alert') => {
    setToast({ title, message, type });
    if (type === 'alert' && chimeRef.current) {
      playClinicalChime();
    }
    setTimeout(() => setToast(null), 6000);
  };

  const syncPatientDrafts = (p) => {
    setActivePatient(p);
    setPrefsDraft(p.comfort_preferences || '');
    setNotesDraft(p.clinical_notes || '');
    setBaseSpo2Draft(p.baseline_spo2 ?? 98.0);
    setBaseHrDraft(p.baseline_hr ?? 72.0);
    setBaseHrvDraft(p.baseline_hrv ?? 65.0);
  };

  const loadEnvironments = async () => {
    try {
      const res = await fetch('/environments');
      const data = await res.json();
      setAllEnvironments(data.environments || {});
    } catch (err) {
      console.error('Could not load environments:', err);
    }
  };

  const loadMemoryAudioState = async () => {
    try {
      const res = await fetch('/memory-audio');
      if (res.ok) setMemoryAudioState(await res.json());
    } catch (err) {}
  };

  const refreshLog = async () => {
    try {
      const res = await fetch('/session-log');
      const data = await res.json();
      setSessionLog((data.session_log || []).slice().reverse().slice(0, 15));
    } catch (err) {}
  };

  const loadEffectiveness = async (code = activePatient.patient_code) => {
    try {
      const res = await fetch(`/patients/${encodeURIComponent(code)}/effectiveness`);
      if (res.ok) {
        const data = await res.json();
        setEffectivenessList(data.effectiveness || []);
      }
    } catch (err) {}
  };

  const loadPatients = async () => {
    try {
      const res = await fetch('/patients');
      if (res.ok) {
        const data = await res.json();
        setPatients(data.patients || []);
        if (data.active_patient) {
          syncPatientDrafts(data.active_patient);
          loadEffectiveness(data.active_patient.patient_code);
        }
      }
    } catch (err) {}
  };

  const switchPatient = async (patientCode) => {
    try {
      const res = await fetch(`/patients/${encodeURIComponent(patientCode)}/activate`, { method: 'POST' });
      if (!res.ok) return;
      const data = await res.json();
      if (data.active_patient) syncPatientDrafts(data.active_patient);
      if (data.vr_state) {
        setComfortClass(data.vr_state.comfort_class || 'calm');
        setConfidence(data.vr_state.confidence || 0.98);
        setActiveSceneName(data.vr_state.scene_name || 'Pool');
        setActiveDisplayName(data.vr_state.display_name || 'Tranquil Pool');
        if (data.vr_state.shap_explanation) setShapValues(data.vr_state.shap_explanation);
      }
      if (data.memory_audio) setMemoryAudioState(data.memory_audio);
      if (data.session_log) setSessionLog(data.session_log.slice().reverse().slice(0, 15));
      await loadPatients();
      await loadEffectiveness(patientCode);
    } catch (err) {
      console.error('Error switching patient:', err);
    }
  };

  const handleCreatePatient = async (e) => {
    e.preventDefault();
    const form = e.target;
    const payload = {
      patient_code: form.elements['patientCode'].value,
      name: form.elements['patientName'].value,
      ward: form.elements['patientWard'].value,
      comfort_preferences: form.elements['patientPrefs'].value,
      clinical_notes: form.elements['patientNotes'].value,
      baseline_spo2: parseFloat(form.elements['baseSpo2'].value) || 98.0,
      baseline_hr: parseFloat(form.elements['baseHr'].value) || 72.0,
      baseline_hrv: parseFloat(form.elements['baseHrv'].value) || 65.0,
      set_active: true,
    };
    try {
      const res = await fetch('/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json();
        alert(err.detail || 'Could not create patient');
        return;
      }
      setShowAddPatient(false);
      await loadPatients();
      await loadMemoryAudioState();
      await refreshLog();
    } catch (err) {
      alert('Network error: ' + err.message);
    }
  };

  const handleSavePatientNotes = async () => {
    try {
      const res = await fetch(`/patients/${encodeURIComponent(activePatient.patient_code)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          comfort_preferences: prefsDraft,
          clinical_notes: notesDraft,
          baseline_spo2: baseSpo2Draft,
          baseline_hr: baseHrDraft,
          baseline_hrv: baseHrvDraft,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        syncPatientDrafts(data.patient);
        setNotesSavedMsg('Saved to PostgreSQL');
        setTimeout(() => setNotesSavedMsg(''), 2500);
      }
    } catch (err) {}
  };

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
      setShapWaterfall(data.shap_waterfall || []);
      setTemporalSummary(data.temporal_summary || null);

      if (data.safety_advisory) {
        setSafetyAlert(data.safety_advisory);
        showToast('Clinical Safety Alert', data.safety_advisory, 'alert');
      } else {
        setSafetyAlert('');
      }

      await refreshLog();
      await loadEffectiveness(activePatient.patient_code);
    } catch (err) {
      console.error('Inference request error:', err);
    }
  };

  const loadScenario = (s, h, v) => {
    setSpo2(s);
    setHr(h);
    setHrv(v);
    analyze(s, h, v);
  };

  const resetForm = () => loadScenario(98.0, 72, 65);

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
    } catch (err) {}
  };

  const handleResetEffectiveness = async () => {
    if (!window.confirm(`Reset Before vs. After VR effectiveness & session scores for ${activePatient.patient_code}?`)) return;
    try {
      const res = await fetch(`/patients/${encodeURIComponent(activePatient.patient_code)}/effectiveness`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setEffectivenessList([]);
        setSessionLog([]);
        showToast('Effectiveness Reset', `Cleared Before vs. After VR history for ${activePatient.patient_code}.`, 'success');
      }
    } catch (err) {}
  };

  const handleEmergencyExit = async () => {
    try {
      const res = await fetch('/emergency-exit', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setActiveSceneName(data.vr_state.scene_name);
        setActiveDisplayName(data.vr_state.display_name);
        setComfortClass(data.vr_state.comfort_class);
        setMemoryAudioState((prev) => ({ ...prev, active: false }));
        showToast('Emergency Safe Fade Active', 'VR faded to Calming Sanctuary & audio muted.', 'success');
      }
    } catch (err) {}
  };

  const deleteCustomPhoto = async (filename) => {
    if (!window.confirm(`Delete custom 360° photo "${filename}"?`)) return;
    try {
      const res = await fetch(`/custom-panorama/${encodeURIComponent(filename)}`, { method: 'DELETE' });
      if (!res.ok) return;
      const data = await res.json();
      if (data.reset_to_default) {
        setActiveSceneName('Pool');
        setActiveDisplayName('Tranquil Pool');
        setComfortClass('calm');
        setConfidence(0.98);
      }
      await loadEnvironments();
    } catch (err) {}
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    const form = e.target;
    const fileInput = form.elements['customFile'];
    const titleInput = form.elements['customTitle'];
    const classInput = form.elements['customComfortClass'];
    if (!fileInput.files.length) return;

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

  const handleMemoryAudioUpload = async (e) => {
    e.preventDefault();
    const form = e.target;
    const fileInput = form.elements['memoryAudioFile'];
    const titleInput = form.elements['memoryAudioTitle'];
    if (!fileInput.files.length) return;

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
    } catch (err) {}
  };

  const deleteMemoryAudio = async () => {
    if (!window.confirm('Delete this memory audio therapy track?')) return;
    try {
      const res = await fetch('/memory-audio', { method: 'DELETE' });
      if (res.ok) {
        setMemoryAudioState({ active: false, filename: '', title: '', audio_url: '' });
        setAudioFeedback('Memory audio track deleted.');
        setAudioFeedbackType('error');
        setTimeout(() => setAudioFeedback(''), 4000);
      }
    } catch (err) {}
  };

  // Startup + WebSocket /ws/vr-sync
  useEffect(() => {
    const syncInitialState = async () => {
      await loadPatients();
      await loadEnvironments();
      await loadMemoryAudioState();
      try {
        const [envRes, logRes] = await Promise.all([fetch('/active-environment'), fetch('/session-log')]);
        const envData = envRes.ok ? await envRes.json() : null;
        const logData = logRes.ok ? await logRes.json() : null;
        const logs = logData?.session_log || [];
        if (logs.length > 0) {
          setSessionLog(logs.slice().reverse().slice(0, 15));
          if (envData && envData.scene_name) {
            setActiveSceneName(envData.scene_name);
            setActiveDisplayName(envData.display_name || envData.scene_name);
            setComfortClass(envData.comfort_class || 'calm');
            setConfidence(envData.confidence ?? 0.98);
            if (envData.shap_explanation) setShapValues(envData.shap_explanation);
          }
        } else {
          await analyze();
        }
      } catch (e) {
        await analyze();
      }
    };
    syncInitialState();

    const wsProto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    let ws;
    try {
      ws = new WebSocket(`${wsProto}://${window.location.host}/ws/vr-sync`);
      ws.onopen = () => setWsConnected(true);
      ws.onclose = () => setWsConnected(false);
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.data) {
            setActiveSceneName(msg.data.scene_name || 'Pool');
            setActiveDisplayName(msg.data.display_name || msg.data.scene_name || 'Tranquil Pool');
            if (msg.data.comfort_class) setComfortClass(msg.data.comfort_class);
          }
        } catch (e) {}
      };
    } catch (e) {}

    const logInterval = setInterval(refreshLog, 4000);
    return () => {
      clearInterval(logInterval);
      if (ws) ws.close();
    };
  }, []);

  const getShapSummary = () => {
    let topFeature = 'HRV';
    let maxVal = shapValues.hrv;
    if (shapValues.spo2 > maxVal) { topFeature = 'SpO₂ Saturation'; maxVal = shapValues.spo2; }
    if (shapValues.hr > maxVal) { topFeature = 'Heart Rate'; maxVal = shapValues.hr; }
    const driverNotes = {
      calm: 'reflects balanced parasympathetic relaxation tone.',
      adjust: 'triggered sensory recalibration threshold.',
      support: 'detected significant physiological load requiring quiet grounding refuge.',
    };
    return `Primary physiological driver: ${topFeature} (${maxVal.toFixed(1)}%) ${driverNotes[comfortClass] || 'influenced AI classification.'}`;
  };

  const getAudioStatusText = () => {
    if (memoryAudioState && memoryAudioState.active && memoryAudioState.title) {
      return `Memory Audio Therapy: ${memoryAudioState.title} (Playing with scenario)`;
    }
    if (activeSceneName && activeSceneName.startsWith('custom_')) {
      return 'Silent (No ambient sound — enable Memory Audio Therapy in Tab 3 to play)';
    }
    return envAudioMap[activeSceneName] || '';
  };

  const tierMap = { calm: 'Tier 1: Relaxation', adjust: 'Tier 2: Recalibration', support: 'Tier 3: Refuge' };

  const envByClass = { calm: [], adjust: [], support: [] };
  Object.entries(allEnvironments).forEach(([key, env]) => {
    if (envByClass[env.comfort_class]) envByClass[env.comfort_class].push({ key, ...env });
  });

  return (
    <div className="app-container">
      <ToastAlert toast={toast} onDismiss={() => setToast(null)} />
      <div className="app-layout">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} wsConnected={wsConnected} />

        <main className="main-content">
          <Header
            title={tabTitles[activeTab]}
            patients={patients}
            activePatient={activePatient}
            switchPatient={switchPatient}
            onOpenAddPatient={() => setShowAddPatient(true)}
            activeDisplayName={activeDisplayName}
            wsConnected={wsConnected}
            chimeEnabled={chimeEnabled}
            setChimeEnabled={setChimeEnabled}
            onEmergencyExit={handleEmergencyExit}
            theme={theme}
            toggleTheme={toggleTheme}
          />

          <section className={`tab-panel ${activeTab === 'tab-telemetry' ? 'active' : ''}`}>
            <TelemetryTab
              spo2={spo2} setSpo2={setSpo2}
              hr={hr} setHr={setHr}
              hrv={hrv} setHrv={setHrv}
              analyze={analyze} resetForm={resetForm} safetyAlert={safetyAlert}
              comfortClass={comfortClass} confidence={confidence} tierMap={tierMap}
              activeDisplayName={activeDisplayName} getAudioStatusText={getAudioStatusText}
              shapValues={shapValues} shapWaterfall={shapWaterfall}
              temporalSummary={temporalSummary} getShapSummary={getShapSummary}
              sessionLog={sessionLog} activePatient={activePatient}
              prefsDraft={prefsDraft} setPrefsDraft={setPrefsDraft}
              notesDraft={notesDraft} setNotesDraft={setNotesDraft}
              baseSpo2Draft={baseSpo2Draft} setBaseSpo2Draft={setBaseSpo2Draft}
              baseHrDraft={baseHrDraft} setBaseHrDraft={setBaseHrDraft}
              baseHrvDraft={baseHrvDraft} setBaseHrvDraft={setBaseHrvDraft}
              handleSavePatientNotes={handleSavePatientNotes} notesSavedMsg={notesSavedMsg}
            />
          </section>

          <section className={`tab-panel ${activeTab === 'tab-environments' ? 'active' : ''}`}>
            <ScenariosTab
              loadScenario={loadScenario}
              envByClass={envByClass}
              allEnvironments={allEnvironments}
              activeSceneName={activeSceneName}
              memoryAudioState={memoryAudioState}
              streamEnvironment={streamEnvironment}
              deleteCustomPhoto={deleteCustomPhoto}
              effectivenessList={effectivenessList}
              onResetEffectiveness={handleResetEffectiveness}
            />
          </section>

          <section className={`tab-panel ${activeTab === 'tab-personalized' ? 'active' : ''}`}>
            <PersonalizedTab
              handleUpload={handleUpload}
              uploadFeedback={uploadFeedback}
              uploadFeedbackType={uploadFeedbackType}
              handleMemoryAudioUpload={handleMemoryAudioUpload}
              memoryAudioState={memoryAudioState}
              toggleMemoryAudio={toggleMemoryAudio}
              deleteMemoryAudio={deleteMemoryAudio}
              audioFeedback={audioFeedback}
              audioFeedbackType={audioFeedbackType}
            />
          </section>

          <section className={`tab-panel ${activeTab === 'tab-audit' ? 'active' : ''}`}>
            <AuditLogTab activePatient={activePatient} sessionLog={sessionLog} />
          </section>

          <section className={`tab-panel ${activeTab === 'tab-worldgen' ? 'active' : ''}`}>
            <WorldExplorerTab
              onWorldGenerated={async (data) => {
                setActiveSceneName(data.scene_name);
                setActiveDisplayName(data.display_name);
                setComfortClass(data.vr_state?.comfort_class || 'calm');
                setConfidence(1.0);
                await loadEnvironments();
                await refreshLog();
                await loadEffectiveness(activePatient.patient_code);
                showToast('🌍 New VR World Active', data.message, 'success');
              }}
            />
          </section>
        </main>
      </div>

      {/* Add Patient Modal */}
      {showAddPatient && (
        <div className="modal-backdrop" onClick={() => setShowAddPatient(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="card-head" style={{ marginBottom: '12px' }}>
              <span className="card-title">Register New Patient / Ward</span>
              <button type="button" className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => setShowAddPatient(false)}>✕</button>
            </div>
            <form onSubmit={handleCreatePatient} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div>
                <label className="mini-label">Patient ID / Code</label>
                <input name="patientCode" className="modal-input" placeholder="#VV-4030" required />
              </div>
              <div>
                <label className="mini-label">Patient Name</label>
                <input name="patientName" className="modal-input" placeholder="e.g. Meera Nair" required />
              </div>
              <div>
                <label className="mini-label">Ward / Bed</label>
                <input name="patientWard" className="modal-input" defaultValue="Palliative Care VR-3" required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                <div>
                  <label className="mini-label">Base SpO₂ %</label>
                  <input name="baseSpo2" type="number" step="0.5" defaultValue="98" className="modal-input" />
                </div>
                <div>
                  <label className="mini-label">Base HR bpm</label>
                  <input name="baseHr" type="number" step="1" defaultValue="72" className="modal-input" />
                </div>
                <div>
                  <label className="mini-label">Base HRV ms</label>
                  <input name="baseHrv" type="number" step="1" defaultValue="65" className="modal-input" />
                </div>
              </div>
              <div>
                <label className="mini-label">Comfort Preferences</label>
                <input name="patientPrefs" className="modal-input" defaultValue="Prefers tranquil water & nature scenes." />
              </div>
              <div>
                <label className="mini-label">Clinical Notes</label>
                <textarea name="patientNotes" rows={2} className="notes-textarea" placeholder="Optional initial notes..." />
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Create &amp; Activate Patient</button>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddPatient(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
