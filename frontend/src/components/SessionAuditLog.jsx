import React, { useState, useEffect } from 'react';
import { Shield, RefreshCw, Download, FileSpreadsheet } from 'lucide-react';

export default function SessionAuditLog() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await fetch('/session-log');
      if (res.ok) {
        const data = await res.json();
        setLogs(data.session_log || []);
      }
    } catch (err) {
      console.warn('Failed to fetch session log:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(fetchLogs, 2500);
    return () => clearInterval(interval);
  }, []);

  const getTierBadge = (cls) => {
    switch (cls) {
      case 'calm':
        return { label: 'Calm (Tier 1)', color: '#34d399', bg: 'rgba(16, 185, 129, 0.18)', border: '#10b981' };
      case 'adjust':
        return { label: 'Adjust (Tier 2)', color: '#fbbf24', bg: 'rgba(245, 158, 11, 0.18)', border: '#f59e0b' };
      case 'support':
      default:
        return { label: 'Support (Tier 3)', color: '#c084fc', bg: 'rgba(139, 92, 246, 0.18)', border: '#8b5cf6' };
    }
  };

  const handleExportCSV = () => {
    if (!logs.length) return alert('Session audit log is empty.');
    const headers = ['Date', 'Time', 'Timestamp', 'SpO2', 'Heart_Rate', 'HRV', 'Comfort_Class', 'Scene', 'Confidence', 'Top_SHAP'];
    const rows = logs.map(r => [
      r.date || (r.timestamp ? new Date(r.timestamp).toISOString().slice(0, 10) : ''),
      r.time || (r.timestamp ? new Date(r.timestamp).toLocaleTimeString() : ''),
      r.timestamp,
      r.spo2,
      r.heart_rate || r.hr,
      r.hrv,
      r.comfort_class,
      r.scene,
      r.confidence,
      r.shap_top
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `VitaVerse_Clinical_Audit_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{
      background: '#0d1629',
      border: '1px solid rgba(37, 99, 235, 0.25)',
      borderRadius: '20px',
      padding: '26px',
      display: 'flex',
      flexDirection: 'column',
      gap: '20px',
      boxShadow: '0 12px 28px rgba(0, 0, 0, 0.4)'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: '800', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #1d4ed8, #2563eb)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff'
            }}>
              <Shield size={20} />
            </div>
            Clinical Telemetry Session Log & Audit Trail
          </h2>
          <p style={{ fontSize: '12px', color: '#94a3b8', margin: '4px 0 0 0' }}>
            Immutable, real-time clinical audit trail of all physiological telemetry, model inferences, and VR headset scene streams
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{
            fontSize: '11px',
            fontWeight: '800',
            padding: '5px 12px',
            borderRadius: '12px',
            background: 'rgba(37, 99, 235, 0.2)',
            color: '#93c5fd',
            border: '1px solid rgba(59, 130, 246, 0.35)'
          }}>
            {logs.length} Recorded Events
          </span>

          <button
            onClick={fetchLogs}
            disabled={loading}
            style={{
              padding: '8px 16px',
              borderRadius: '12px',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#cbd5e1',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              fontWeight: '700'
            }}
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>

          <button
            onClick={handleExportCSV}
            style={{
              padding: '8px 16px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #1d4ed8, #2563eb)',
              border: '1px solid rgba(96, 165, 250, 0.4)',
              color: '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              fontWeight: '700',
              boxShadow: '0 4px 14px rgba(37, 99, 235, 0.35)'
            }}
          >
            <Download size={14} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Table Container */}
      <div style={{
        overflowX: 'auto',
        borderRadius: '16px',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        background: 'rgba(11, 18, 33, 0.95)'
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12.5px' }}>
          <thead>
            <tr style={{ background: 'rgba(15, 23, 42, 0.95)', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', color: '#94a3b8' }}>
              <th style={{ padding: '14px 18px', fontWeight: '700', textTransform: 'uppercase', fontSize: '10.5px', letterSpacing: '0.6px' }}>Date</th>
              <th style={{ padding: '14px 18px', fontWeight: '700', textTransform: 'uppercase', fontSize: '10.5px', letterSpacing: '0.6px' }}>Time</th>
              <th style={{ padding: '14px 18px', fontWeight: '700', textTransform: 'uppercase', fontSize: '10.5px', letterSpacing: '0.6px' }}>SpO₂ Level</th>
              <th style={{ padding: '14px 18px', fontWeight: '700', textTransform: 'uppercase', fontSize: '10.5px', letterSpacing: '0.6px' }}>Heart Rate</th>
              <th style={{ padding: '14px 18px', fontWeight: '700', textTransform: 'uppercase', fontSize: '10.5px', letterSpacing: '0.6px' }}>HRV RMSSD</th>
              <th style={{ padding: '14px 18px', fontWeight: '700', textTransform: 'uppercase', fontSize: '10.5px', letterSpacing: '0.6px' }}>Therapeutic Tier</th>
              <th style={{ padding: '14px 18px', fontWeight: '700', textTransform: 'uppercase', fontSize: '10.5px', letterSpacing: '0.6px' }}>Assigned Scene</th>
              <th style={{ padding: '14px 18px', fontWeight: '700', textTransform: 'uppercase', fontSize: '10.5px', letterSpacing: '0.6px' }}>Confidence</th>
              <th style={{ padding: '14px 18px', fontWeight: '700', textTransform: 'uppercase', fontSize: '10.5px', letterSpacing: '0.6px' }}>Primary SHAP Driver</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan="9" style={{ padding: '36px', textAlign: 'center', color: '#64748b' }}>
                  No telemetry sessions recorded yet. Run an analysis in Tab 1 to populate the audit trail.
                </td>
              </tr>
            ) : (
              logs.map((entry, idx) => {
                const tier = getTierBadge(entry.comfort_class);
                const dateStr = entry.date || (entry.timestamp ? new Date(entry.timestamp).toLocaleDateString() : 'Today');
                const timeStr = entry.time || (entry.timestamp ? new Date(entry.timestamp).toLocaleTimeString() : 'Just now');

                return (
                  <tr
                    key={idx}
                    style={{
                      borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                      background: idx % 2 === 0 ? 'transparent' : 'rgba(255, 255, 255, 0.015)'
                    }}
                  >
                    <td style={{ padding: '14px 18px', color: '#94a3b8', fontFamily: 'monospace' }}>{dateStr}</td>
                    <td style={{ padding: '14px 18px', color: '#cbd5e1', fontFamily: 'monospace' }}>{timeStr}</td>
                    <td style={{ padding: '14px 18px', color: entry.spo2 < 92 ? '#ef4444' : '#34d399', fontWeight: '700', fontFamily: 'monospace' }}>
                      {entry.spo2?.toFixed(1)}%
                    </td>
                    <td style={{ padding: '14px 18px', color: '#ffffff', fontWeight: '700', fontFamily: 'monospace' }}>
                      {Math.round(entry.heart_rate || entry.hr || 0)} bpm
                    </td>
                    <td style={{ padding: '14px 18px', color: '#60a5fa', fontWeight: '700', fontFamily: 'monospace' }}>
                      {Math.round(entry.hrv || 0)} ms
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      <span style={{
                        fontSize: '10.5px',
                        fontWeight: '800',
                        padding: '3px 10px',
                        borderRadius: '8px',
                        background: tier.bg,
                        color: tier.color,
                        border: `1px solid ${tier.border}40`
                      }}>
                        {tier.label}
                      </span>
                    </td>
                    <td style={{ padding: '14px 18px', fontWeight: '700', color: '#f8fafc' }}>
                      {entry.scene}
                    </td>
                    <td style={{ padding: '14px 18px', color: '#cbd5e1', fontFamily: 'monospace' }}>
                      {(entry.confidence * 100).toFixed(1)}%
                    </td>
                    <td style={{ padding: '14px 18px', color: '#93c5fd', fontWeight: '700', fontFamily: 'monospace' }}>
                      {entry.shap_top?.toUpperCase() || 'N/A'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: '#64748b' }}>
        <span>Showing last {logs.length} logged patient telemetry interactions</span>
        <span style={{ color: '#10b981', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 6px #10b981' }} />
          Live Audit Stream Active
        </span>
      </div>
    </div>
  );
}
