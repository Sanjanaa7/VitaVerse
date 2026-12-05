import React from 'react';

export function playClinicalChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [660, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.16);
      gain.gain.setValueAtTime(0.08, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.36);
    });
  } catch (e) {}
}

export default function ToastAlert({ toast, onDismiss }) {
  if (!toast) return null;
  return (
    <div className={`clinical-toast ${toast.type || 'alert'}`} role="alert">
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
        <span style={{ fontSize: '1.1rem' }}>{toast.type === 'success' ? '✓' : '🚨'}</span>
        <div>
          <div style={{ fontWeight: 800, fontSize: '0.82rem' }}>{toast.title}</div>
          <div style={{ fontSize: '0.75rem', opacity: 0.92 }}>{toast.message}</div>
        </div>
      </div>
      <button type="button" className="toast-close-btn" onClick={onDismiss}>✕</button>
    </div>
  );
}
