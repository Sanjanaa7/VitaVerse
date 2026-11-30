import React, { useState, useEffect } from 'react';
import { TrendingUp, Activity, BarChart3, Clock, Sparkles } from 'lucide-react';

export default function BiomarkerAnalyticsChart({ currentSpo2, currentHr, currentHrv }) {
  const [timeRange, setTimeRange] = useState('1m');
  const [dataPoints, setDataPoints] = useState([
    { time: '12:20', spo2: 95.0, hr: 84, hrv: 42 },
    { time: '12:22', spo2: 96.0, hr: 80, hrv: 48 },
    { time: '12:24', spo2: 96.5, hr: 78, hrv: 52 },
    { time: '12:26', spo2: 97.0, hr: 75, hrv: 58 },
    { time: '12:28', spo2: 97.5, hr: 73, hrv: 62 },
    { time: '12:30', spo2: 98.0, hr: 71, hrv: 66 },
    { time: '12:32', spo2: currentSpo2 || 98.0, hr: currentHr || 70, hrv: currentHrv || 68 },
  ]);

  // Append new telemetry reading on vitals update
  useEffect(() => {
    const now = new Date();
    const timeStr = `${now.getHours()}:${now.getMinutes() < 10 ? '0' : ''}${now.getMinutes()}`;
    setDataPoints(prev => {
      const updated = [...prev.slice(-9), { time: timeStr, spo2: currentSpo2, hr: currentHr, hrv: currentHrv }];
      return updated;
    });
  }, [currentSpo2, currentHr, currentHrv]);

  // Generate SVG path for an array of numbers
  const generatePath = (values, minVal, maxVal, width = 600, height = 150) => {
    if (values.length < 2) return '';
    const step = width / (values.length - 1);
    const points = values.map((val, idx) => {
      const clamped = Math.max(minVal, Math.min(maxVal, val));
      const normalized = (clamped - minVal) / (maxVal - minVal || 1);
      const y = height - (normalized * (height - 20) + 10);
      const x = idx * step;
      return `${x},${y}`;
    });
    return `M ${points.join(' L ')}`;
  };

  const spo2Values = dataPoints.map(d => d.spo2);
  const hrValues = dataPoints.map(d => d.hr);
  const hrvValues = dataPoints.map(d => d.hrv);

  const spo2Path = generatePath(spo2Values, 85, 100);
  const hrPath = generatePath(hrValues, 50, 120);
  const hrvPath = generatePath(hrvValues, 10, 100);

  return (
    <div className="glass-panel" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Chart Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#f8fafc', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingUp size={18} color="#00d2ff" />
            Biomarker Trends & Autonomic Recovery Analytics
          </h3>
          <span style={{ fontSize: '11px', color: '#94a3b8' }}>
            Real-time trajectory tracking SpO₂, Heart Rate and Parasympathetic HRV slope
          </span>
        </div>

        {/* Legend & Filter Tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Legend */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12px', fontWeight: '600' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#00d2ff', boxShadow: '0 0 6px #00d2ff' }}></span>
              <span style={{ color: '#cbd5e1' }}>SpO₂ (%)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f43f5e', boxShadow: '0 0 6px #f43f5e' }}></span>
              <span style={{ color: '#cbd5e1' }}>HR (bpm)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#a855f7', boxShadow: '0 0 6px #a855f7' }}></span>
              <span style={{ color: '#cbd5e1' }}>HRV (ms)</span>
            </div>
          </div>

          {/* Time range pills */}
          <div style={{ display: 'flex', gap: '4px', background: 'rgba(9, 19, 43, 0.8)', padding: '3px', borderRadius: '8px', border: '1px solid rgba(45, 78, 140, 0.4)' }}>
            {['1m', '5m', '15m', '1h'].map(range => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                style={{
                  padding: '4px 8px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: '700',
                  border: 'none',
                  cursor: 'pointer',
                  background: timeRange === range ? '#0072ff' : 'transparent',
                  color: timeRange === range ? '#ffffff' : '#94a3b8'
                }}
              >
                {range}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* SVG Canvas Line Graph */}
      <div style={{
        position: 'relative',
        background: 'rgba(7, 14, 33, 0.85)',
        borderRadius: '14px',
        padding: '16px 12px 10px 12px',
        border: '1px solid rgba(45, 78, 140, 0.5)',
        overflow: 'hidden'
      }}>
        {/* Subtle grid lines */}
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '16px 0', pointerEvents: 'none', opacity: 0.15 }}>
          <div style={{ borderBottom: '1px dashed #38bdf8', width: '100%' }}></div>
          <div style={{ borderBottom: '1px dashed #38bdf8', width: '100%' }}></div>
          <div style={{ borderBottom: '1px dashed #38bdf8', width: '100%' }}></div>
        </div>

        <svg viewBox="0 0 600 150" style={{ width: '100%', height: '160px', overflow: 'visible' }}>
          <defs>
            <linearGradient id="cyanGlow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00d2ff" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#00d2ff" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="roseGlow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* SpO2 Curve */}
          <path d={spo2Path} fill="none" stroke="#00d2ff" strokeWidth="2.5" strokeLinecap="round" />
          
          {/* Heart Rate Curve */}
          <path d={hrPath} fill="none" stroke="#f43f5e" strokeWidth="2" strokeLinecap="round" />

          {/* HRV Curve */}
          <path d={hrvPath} fill="none" stroke="#a855f7" strokeWidth="2" strokeDasharray="5,4" strokeLinecap="round" />
        </svg>

        {/* X Axis labels */}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#64748b', marginTop: '6px' }}>
          {dataPoints.map((dp, i) => (
            <span key={i} className="mono-num">{dp.time}</span>
          ))}
        </div>
      </div>

      {/* KPI Recovery Metrics Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
        <div style={{ background: 'rgba(9, 19, 43, 0.6)', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(45, 78, 140, 0.35)' }}>
          <span style={{ fontSize: '11px', color: '#94a3b8' }}>Session Mean Heart Rate:</span>
          <div className="mono-num" style={{ fontSize: '16px', fontWeight: '800', color: '#f8fafc' }}>
            74.2 <span style={{ fontSize: '11px', fontWeight: '600', color: '#64748b' }}>bpm (-10 bpm reduction)</span>
          </div>
        </div>

        <div style={{ background: 'rgba(9, 19, 43, 0.6)', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(45, 78, 140, 0.35)' }}>
          <span style={{ fontSize: '11px', color: '#94a3b8' }}>Autonomic Stabilization (HRV):</span>
          <div className="mono-num" style={{ fontSize: '16px', fontWeight: '800', color: '#00d2ff' }}>
            +26.0 ms <span style={{ fontSize: '11px', fontWeight: '600', color: '#10b981' }}>(Parasympathetic Tone ↑)</span>
          </div>
        </div>

        <div style={{ background: 'rgba(9, 19, 43, 0.6)', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(45, 78, 140, 0.35)' }}>
          <span style={{ fontSize: '11px', color: '#94a3b8' }}>VR Sensory Comfort Index:</span>
          <div className="mono-num" style={{ fontSize: '16px', fontWeight: '800', color: '#a855f7' }}>
            94.8% <span style={{ fontSize: '11px', fontWeight: '600', color: '#c084fc' }}>(Tier 1 Calm)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
