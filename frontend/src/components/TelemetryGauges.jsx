import React from 'react';
import { Heart, Activity, Waves, Play, RotateCcw } from 'lucide-react';

export default function TelemetryGauges({
  spo2,
  setSpo2,
  heartRate,
  setHeartRate,
  hrv,
  setHrv,
  onAnalyze,
  onReset,
  loading
}) {
  const getSpo2Status = (val) => {
    if (val >= 95) return { text: 'Optimal Peripheral Perfusion', color: '#10b981' };
    if (val >= 92) return { text: 'Borderline Saturation', color: '#f59e0b' };
    return { text: 'Hypoxia Alert', color: '#ef4444' };
  };

  const getHrStatus = (val) => {
    if (val < 60) return { text: 'Sinus Bradycardia', color: '#60a5fa' };
    if (val <= 100) return { text: 'Normal Sinus Rhythm', color: '#10b981' };
    return { text: 'Tachycardia Elevation', color: '#ef4444' };
  };

  const getHrvStatus = (val) => {
    if (val >= 50) return { text: 'High Parasympathetic Vagal Tone', color: '#10b981' };
    if (val >= 30) return { text: 'Moderate Autonomic Arousal', color: '#f59e0b' };
    return { text: 'Suppressed Autonomic Tone', color: '#ef4444' };
  };

  const spo2Status = getSpo2Status(spo2);
  const hrStatus = getHrStatus(heartRate);
  const hrvStatus = getHrvStatus(hrv);

  return (
    <div style={{
      background: '#0d1629',
      border: '1px solid rgba(37, 99, 235, 0.25)',
      borderRadius: '20px',
      padding: '24px',
      display: 'flex',
      flexDirection: 'column',
      gap: '22px',
      boxShadow: '0 12px 28px rgba(0, 0, 0, 0.4)'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <Activity size={20} color="#3b82f6" />
            Patient Biofeedback Telemetry
          </h3>
          <p style={{ fontSize: '11.5px', color: '#94a3b8', margin: '2px 0 0 0' }}>
            Real-time biomarker telemetry sliders and pulse rate gauges
          </p>
        </div>
        <button
          onClick={onReset}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 14px',
            borderRadius: '12px',
            fontSize: '11.5px',
            fontWeight: '700',
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            color: '#cbd5e1',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
        >
          <RotateCcw size={13} />
          Reset Baseline
        </button>
      </div>

      {/* Giant Navy Metric Cards (Matching User's Reference Image) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
        {/* Heart Rate Giant Blue Card */}
        <div style={{
          background: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)',
          borderRadius: '18px',
          padding: '18px',
          color: '#ffffff',
          boxShadow: '0 8px 24px rgba(29, 78, 216, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.6px', opacity: 0.9 }}>
              Heart Rate
            </span>
            <Heart size={16} fill="#ffffff" />
          </div>
          <div style={{ fontSize: '36px', fontWeight: '800', margin: '8px 0 2px 0', letterSpacing: '-1px', lineHeight: 1 }}>
            {Math.round(heartRate)} <span style={{ fontSize: '15px', fontWeight: '700' }}>bpm</span>
          </div>
          <div style={{ fontSize: '10.5px', fontWeight: '600', opacity: 0.9 }}>
            ● {hrStatus.text}
          </div>
        </div>

        {/* SpO2 Navy Card */}
        <div style={{
          background: 'linear-gradient(135deg, #0e1a33 0%, #132448 100%)',
          border: '1px solid rgba(59, 130, 246, 0.3)',
          borderRadius: '18px',
          padding: '18px',
          color: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.6px', color: '#94a3b8' }}>
              SpO₂ Oxygen
            </span>
            <span style={{ fontSize: '10px', fontWeight: '800', color: spo2Status.color }}>
              {spo2 >= 95 ? 'OPTIMAL' : 'ATTENTION'}
            </span>
          </div>
          <div style={{ fontSize: '36px', fontWeight: '800', margin: '8px 0 2px 0', letterSpacing: '-1px', lineHeight: 1, color: spo2Status.color }}>
            {spo2.toFixed(1)}<span style={{ fontSize: '18px' }}>%</span>
          </div>
          <div style={{ fontSize: '10.5px', color: '#94a3b8' }}>
            ● {spo2Status.text}
          </div>
        </div>

        {/* HRV Navy Card */}
        <div style={{
          background: 'linear-gradient(135deg, #0e1a33 0%, #132448 100%)',
          border: '1px solid rgba(59, 130, 246, 0.3)',
          borderRadius: '18px',
          padding: '18px',
          color: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.6px', color: '#94a3b8' }}>
              HRV RMSSD
            </span>
            <span style={{ fontSize: '10px', fontWeight: '800', color: hrvStatus.color }}>
              VAGAL TONE
            </span>
          </div>
          <div style={{ fontSize: '36px', fontWeight: '800', margin: '8px 0 2px 0', letterSpacing: '-1px', lineHeight: 1, color: '#60a5fa' }}>
            {Math.round(hrv)} <span style={{ fontSize: '15px', fontWeight: '700' }}>ms</span>
          </div>
          <div style={{ fontSize: '10.5px', color: '#94a3b8' }}>
            ● {hrvStatus.text}
          </div>
        </div>
      </div>

      {/* Sliders */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* SpO2 Slider */}
        <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '12px 16px', borderRadius: '14px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{ fontSize: '12px', fontWeight: '700', color: '#e2e8f0' }}>Oxygen Saturation (SpO₂)</span>
            <span style={{ fontFamily: 'monospace', fontWeight: '700', color: spo2Status.color }}>{spo2.toFixed(1)}%</span>
          </div>
          <input
            type="range"
            min="70"
            max="100"
            step="0.5"
            value={spo2}
            onChange={(e) => setSpo2(parseFloat(e.target.value))}
            style={{ width: '100%', accentColor: '#2563eb', cursor: 'pointer' }}
          />
        </div>

        {/* Heart Rate Slider */}
        <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '12px 16px', borderRadius: '14px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{ fontSize: '12px', fontWeight: '700', color: '#e2e8f0' }}>Heart Rate (Pulse)</span>
            <span style={{ fontFamily: 'monospace', fontWeight: '700', color: '#60a5fa' }}>{Math.round(heartRate)} bpm</span>
          </div>
          <input
            type="range"
            min="40"
            max="160"
            step="1"
            value={heartRate}
            onChange={(e) => setHeartRate(parseFloat(e.target.value))}
            style={{ width: '100%', accentColor: '#2563eb', cursor: 'pointer' }}
          />
        </div>

        {/* HRV Slider */}
        <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '12px 16px', borderRadius: '14px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{ fontSize: '12px', fontWeight: '700', color: '#e2e8f0' }}>Heart Rate Variability (HRV)</span>
            <span style={{ fontFamily: 'monospace', fontWeight: '700', color: '#60a5fa' }}>{Math.round(hrv)} ms</span>
          </div>
          <input
            type="range"
            min="5"
            max="120"
            step="1"
            value={hrv}
            onChange={(e) => setHrv(parseFloat(e.target.value))}
            style={{ width: '100%', accentColor: '#2563eb', cursor: 'pointer' }}
          />
        </div>
      </div>

      {/* Main Analyze & Stream to VR Action Button */}
      <button
        onClick={onAnalyze}
        disabled={loading}
        style={{
          width: '100%',
          padding: '15px',
          borderRadius: '16px',
          background: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)',
          border: '1px solid rgba(96, 165, 250, 0.4)',
          color: '#ffffff',
          fontSize: '14px',
          fontWeight: '800',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
          cursor: loading ? 'not-allowed' : 'pointer',
          boxShadow: '0 8px 24px rgba(37, 99, 235, 0.45)',
          transition: 'all 0.2s ease'
        }}
      >
        <Play size={18} fill="#ffffff" />
        {loading ? 'Evaluating AI Model...' : 'Analyze Vitals & Stream to VR Headset ▶'}
      </button>
    </div>
  );
}
