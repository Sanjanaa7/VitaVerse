import React from 'react';
import { Cpu, CheckCircle, Info } from 'lucide-react';

export default function ShapWaterfall({ prediction }) {
  if (!prediction) {
    return (
      <div className="glass-panel" style={{ padding: '20px', textAlign: 'center' }}>
        <p style={{ color: '#94a3b8', fontSize: '13px', margin: 0 }}>
          Click "Analyze Vitals & Stream to VR Headset" to evaluate biomarker contributions with Explainable AI.
        </p>
      </div>
    );
  }

  const { comfort_class, confidence, shap_explanation, scene, scene_description } = prediction;

  const getTierBadge = (cls) => {
    switch (cls) {
      case 'calm':
        return { label: 'Tier 1: Deep Relaxation (Calm)', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.15)' };
      case 'adjust':
        return { label: 'Tier 2: Sensory Recalibration (Adjust)', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)' };
      case 'support':
      default:
        return { label: 'Tier 3: Grounded Sanctuary (Support)', color: '#a855f7', bg: 'rgba(168, 85, 247, 0.15)' };
    }
  };

  const tierInfo = getTierBadge(comfort_class);

  // Parse SHAP explanation
  const shapFeatures = [
    { name: 'Heart Rate Variability (HRV - Autonomic Stability)', key: 'hrv', val: shap_explanation?.hrv || 0 },
    { name: 'Blood Oxygen Saturation (SpO₂ Level)', key: 'spo2', val: shap_explanation?.spo2 || 0 },
    { name: 'Heart Rate (Pulse Arousal)', key: 'heart_rate', val: shap_explanation?.heart_rate || 0 },
  ];

  const maxVal = Math.max(0.01, ...shapFeatures.map(f => Math.abs(f.val)));

  return (
    <div className="glass-panel" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Cpu size={19} color="#00d2ff" />
          <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#f8fafc', margin: 0 }}>
            Explainable AI (SHAP Biomarker Contribution)
          </h3>
        </div>
        <span style={{ fontSize: '12px', fontWeight: '700', padding: '3px 10px', borderRadius: '9999px', background: tierInfo.bg, color: tierInfo.color, border: `1px solid ${tierInfo.color}40` }}>
          {tierInfo.label}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(9, 19, 43, 0.75)', padding: '14px 18px', borderRadius: '14px', border: '1px solid rgba(45, 78, 140, 0.5)' }}>
        <div>
          <span style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: '700' }}>Recommended VR Environment:</span>
          <div style={{ fontSize: '16px', fontWeight: '800', color: '#00d2ff', marginTop: '2px' }}>{scene}</div>
          <span style={{ fontSize: '12px', color: '#cbd5e1' }}>{scene_description}</span>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: '700' }}>AI Decision Confidence:</span>
          <div className="mono-num" style={{ fontSize: '22px', fontWeight: '800', color: '#f8fafc' }}>
            {(confidence * 100).toFixed(1)}%
          </div>
        </div>
      </div>

      {/* SHAP Bars */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <span style={{ fontSize: '11.5px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase' }}>
          Individual Biomarker Decision Weights:
        </span>
        {shapFeatures.map((feat) => {
          const absVal = Math.abs(feat.val);
          const percent = Math.min(100, (absVal / maxVal) * 100);
          const isPositive = feat.val >= 0;

          return (
            <div key={feat.key} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px' }}>
                <span style={{ color: '#cbd5e1', fontWeight: '600' }}>{feat.name}</span>
                <span className="mono-num" style={{ color: isPositive ? '#00d2ff' : '#f87171', fontWeight: '700' }}>
                  {isPositive ? '+' : ''}{feat.val.toFixed(3)} SHAP
                </span>
              </div>
              <div style={{ width: '100%', height: '8px', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '9999px', overflow: 'hidden' }}>
                <div style={{
                  width: `${percent}%`,
                  height: '100%',
                  background: isPositive ? 'linear-gradient(90deg, #0072ff, #00d2ff)' : 'linear-gradient(90deg, #ef4444, #f87171)',
                  borderRadius: '9999px',
                  boxShadow: isPositive ? '0 0 10px rgba(0, 210, 255, 0.4)' : 'none',
                  transition: 'width 0.4s ease'
                }}></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
