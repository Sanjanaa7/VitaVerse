import React from 'react';

export default function AuditLogTab({ activePatient, sessionLog }) {
  const encodedCode = encodeURIComponent(activePatient.patient_code);

  return (
    <div className="log-card">
      <div className="card-head" style={{ marginBottom: '8px', paddingBottom: '6px' }}>
        <div>
          <span className="card-title">Clinical Telemetry Session Log — {activePatient.patient_code}</span>
          <span style={{ fontSize: '0.74rem', color: 'var(--text-dim)', marginLeft: '10px' }}>
            ({activePatient.ward})
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <a href={`/reports/${encodedCode}/pdf`} target="_blank" rel="noreferrer" className="btn-export-report">
            📄 Export PDF Report
          </a>
          <a href={`/reports/${encodedCode}/csv`} target="_blank" rel="noreferrer" className="btn-export-csv">
            📊 Export CSV
          </a>
          <span className="card-tag">PostgreSQL Audit Trail</span>
        </div>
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
              const isAiEnv = (entry.scene || '').startsWith('AI Environment:');
              const driverLabel = entry.shap_top === 'ai_world' ? 'AI / MAP 360°' : (entry.shap_top?.toUpperCase() || '—');
              return (
                <tr key={idx}>
                  <td style={{ color: 'var(--text-dim)', fontWeight: 600, fontFamily: 'monospace', fontSize: '0.75rem' }}>{entryDate}</td>
                  <td style={{ color: 'var(--text-main)', fontWeight: 700, fontFamily: 'monospace', fontSize: '0.75rem' }}>{entry.time}</td>
                  <td><strong style={{ color: 'var(--spo2-color)' }}>{entry.spo2}%</strong></td>
                  <td><strong style={{ color: 'var(--hr-color)' }}>{entry.hr} bpm</strong></td>
                  <td><strong style={{ color: 'var(--hrv-color)' }}>{entry.hrv} ms</strong></td>
                  <td><span className={`log-badge ${bCls}`}>{entry.comfort_class.toUpperCase()}</span></td>
                  <td style={{ fontWeight: 600, color: isAiEnv ? 'var(--accent-bright)' : 'var(--text-main)' }}>{entry.scene}</td>
                  <td>{entry.confidence}</td>
                  <td style={{ color: 'var(--accent-bright)', fontWeight: 600 }}>{driverLabel}</td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
