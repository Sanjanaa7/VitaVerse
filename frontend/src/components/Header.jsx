import React from 'react';

export default function Header({
  title,
  patients,
  activePatient,
  switchPatient,
  onOpenAddPatient,
  activeDisplayName,
  wsConnected,
  chimeEnabled,
  setChimeEnabled,
  onEmergencyExit,
}) {
  return (
    <header className="hospital-header">
      <div className="hospital-brand">
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="header-tab-title">{title}</div>
          <div className="header-tab-sub">Closed-Loop VR Palliative Care Biofeedback System</div>
        </div>
      </div>
      <div className="meta-pills">
        <div className="patient-select-pill">
          <span style={{ color: '#94a3b8' }}>Patient:</span>
          <select
            className="patient-select"
            value={activePatient.patient_code}
            onChange={(e) => switchPatient(e.target.value)}
            title="Switch active patient & ward"
          >
            {patients.length === 0 ? (
              <option value={activePatient.patient_code}>{activePatient.patient_code} · {activePatient.name}</option>
            ) : (
              patients.map((p) => (
                <option key={p.patient_code} value={p.patient_code}>
                  {p.patient_code} · {p.name}
                </option>
              ))
            )}
          </select>
        </div>
        <button type="button" className="btn-add-patient" onClick={onOpenAddPatient}>
          + Patient
        </button>
        <div className="meta-pill">Unit: <strong>{activePatient.ward}</strong></div>
        <div className="meta-pill" style={{ borderColor: 'rgba(56,189,248,0.35)' }}>
          <strong style={{ color: '#38bdf8' }}>VR Stream:</strong>{' '}
          <span style={{ color: '#e2e8f0', fontWeight: 700 }}>{activeDisplayName}</span>
        </div>
        <button
          type="button"
          className="btn-chime-toggle"
          onClick={() => setChimeEnabled(!chimeEnabled)}
          title="Toggle subtle clinical alert chime when SpO2 < 92%"
        >
          {chimeEnabled ? '🔔 Chime On' : '🔕 Muted'}
        </button>
        <button
          type="button"
          className="btn-emergency-exit"
          onClick={onEmergencyExit}
          title="1-Click Emergency Exit VR / Fade to Calming Sanctuary"
        >
          ⚠ Emergency Fade
        </button>
        <div className="meta-pill status-live">
          <span className="live-pulse"></span>
          <span>{wsConnected ? 'WS Live' : 'Unity VR Synced'}</span>
        </div>
      </div>
    </header>
  );
}
