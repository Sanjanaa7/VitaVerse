import React, { useState, useRef } from 'react';
import { AudioHeadsetIcon } from './MedicalIcons';

export default function PersonalizedTab({
  handleUpload,
  uploadFeedback,
  uploadFeedbackType,
  handleMemoryAudioUpload,
  memoryAudioState,
  toggleMemoryAudio,
  deleteMemoryAudio,
  audioFeedback,
  audioFeedbackType,
}) {
  const [browserPlaying, setBrowserPlaying] = useState(false);
  const audioRef = useRef(null);

  const toggleBrowserPreview = () => {
    if (!audioRef.current) return;
    if (browserPlaying) {
      audioRef.current.pause();
      setBrowserPlaying(false);
    } else {
      audioRef.current.play().then(() => setBrowserPlaying(true)).catch(() => {});
    }
  };

  return (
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

      {/* Memory Audio Therapy + Browser Waveform Player */}
      <div className="card">
        <div className="card-head">
          <span className="card-title">Memory Audio Therapy</span>
          <span className="card-tag" style={{ background: 'rgba(217,70,239,0.15)', color: '#e879f9', borderColor: 'rgba(217,70,239,0.3)' }}>Reminiscence Audio</span>
        </div>
        <div style={{ fontSize: '0.71rem', color: 'var(--text-muted)', lineHeight: 1.35, marginBottom: '8px' }}>
          Upload a patient's personal voice recording, prayer, or calming music. Preview in browser or stream to the VR headset.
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

        {/* Active Track Box + Browser Waveform Preview */}
        {memoryAudioState.filename && (
          <div style={{ marginTop: '10px', padding: '10px', background: 'rgba(162,28,175,0.12)', border: '1px solid rgba(192,38,211,0.3)', borderRadius: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AudioHeadsetIcon />
                <div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#f0abfc' }}>{memoryAudioState.title || memoryAudioState.filename}</div>
                  <div style={{ fontSize: '0.67rem', color: '#d8b4fe' }}>
                    {memoryAudioState.active ? 'Playing across all VR environments' : 'Muted in VR headset'}
                  </div>
                </div>
              </div>
              <span style={{
                fontSize: '0.65rem', padding: '2px 6px', borderRadius: '10px', fontWeight: 700,
                background: memoryAudioState.active ? 'rgba(34,197,94,0.2)' : 'rgba(148,163,184,0.2)',
                color: memoryAudioState.active ? '#4ade80' : '#94a3b8',
                border: `1px solid ${memoryAudioState.active ? 'rgba(34,197,94,0.4)' : 'rgba(148,163,184,0.4)'}`,
              }}>{memoryAudioState.active ? 'VR PLAYING' : 'VR MUTED'}</span>
            </div>

            {/* Browser Waveform Player */}
            <div className="waveform-player-row">
              <button type="button" className="waveform-play-btn" onClick={toggleBrowserPreview}>
                {browserPlaying ? '⏸ Browser' : '▶ Preview'}
              </button>
              <div className={`waveform-bars ${browserPlaying ? 'playing' : ''}`}>
                {Array.from({ length: 18 }).map((_, i) => (
                  <span key={i} style={{ animationDelay: `${(i % 6) * 0.1}s` }} />
                ))}
              </div>
              <audio
                ref={audioRef}
                src={`/static/uploads/${memoryAudioState.filename}`}
                onEnded={() => setBrowserPlaying(false)}
              />
            </div>

            <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
              <button type="button" onClick={toggleMemoryAudio}
                style={{ flex: 1, fontSize: '0.72rem', padding: '5px 8px', borderRadius: '4px', fontWeight: 600, cursor: 'pointer', background: '#334155', color: '#fff', border: '1px solid #475569' }}>
                {memoryAudioState.active ? '⏸ Mute in VR' : '▶ Play in VR'}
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
  );
}
