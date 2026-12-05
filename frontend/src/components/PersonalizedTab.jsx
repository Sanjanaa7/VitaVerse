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
    <div className="personalized-stack">
      {/* Custom 360° Photo Upload Card */}
      <div className="card personalized-card">
        <div className="card-head" style={{ marginBottom: '12px', paddingBottom: '10px' }}>
          <span className="card-title">Upload Custom 360° Photo</span>
          <span className="card-tag">Patient Horizon</span>
        </div>
        <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div>
            <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>
              360° Panorama File (.jpg, .png, .exr):
            </label>
            <input type="file" name="customFile" accept=".jpg,.jpeg,.png,.exr" required
              style={{ fontSize: '0.74rem', color: 'var(--text-main)', width: '100%', padding: '6px', background: 'var(--input-bg)', border: '1px solid var(--card-border)', borderRadius: '5px' }} />
          </div>
          <div>
            <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>
              Environment Label:
            </label>
            <input type="text" name="customTitle" placeholder="e.g. Patient's Garden / Childhood Veranda"
              style={{ fontSize: '0.75rem', color: 'var(--text-main)', width: '100%', padding: '7px 9px', background: 'var(--input-bg)', border: '1px solid var(--card-border)', borderRadius: '5px', outline: 'none' }} />
          </div>
          <div>
            <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>
              Therapeutic Comfort Tier:
            </label>
            <select name="customComfortClass"
              style={{ fontSize: '0.75rem', color: 'var(--text-main)', width: '100%', padding: '7px 9px', background: 'var(--input-bg)', border: '1px solid var(--card-border)', borderRadius: '5px', outline: 'none' }}>
              <option value="calm">🟢 Tier 1: Calm / Relaxation</option>
              <option value="adjust">🟡 Tier 2: Adjust / Recalibration</option>
              <option value="support">🟣 Tier 3: Support / Grounded Refuge</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary personalized-submit-btn">Upload &amp; Stream to VR Headset ▶</button>
          {uploadFeedback && (
            <div style={{
              fontSize: '0.72rem', fontWeight: 600, padding: '7px 9px', borderRadius: '4px', textAlign: 'center',
              background: uploadFeedbackType === 'success' ? 'var(--calm-bg)' : uploadFeedbackType === 'error' ? 'rgba(239, 68, 68, 0.14)' : 'var(--accent-soft)',
              color: uploadFeedbackType === 'success' ? 'var(--calm-text)' : uploadFeedbackType === 'error' ? '#dc2626' : 'var(--accent-bright)',
            }}>{uploadFeedback}</div>
          )}
        </form>
      </div>

      {/* Memory Audio Therapy + Browser Waveform Player (Below Photo Upload) */}
      <div className="card personalized-card">
        <div className="card-head" style={{ marginBottom: '12px', paddingBottom: '10px' }}>
          <span className="card-title">Memory Audio Therapy</span>
          <span className="card-tag" style={{ background: 'rgba(162,28,175,0.12)', color: '#a21caf', borderColor: 'rgba(162,28,175,0.3)' }}>Reminiscence Audio</span>
        </div>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.4, marginBottom: '10px' }}>
          Upload a patient&apos;s personal voice recording, prayer, or calming music. Preview in browser or stream to the VR headset.
        </div>

        <form onSubmit={handleMemoryAudioUpload} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div>
            <label style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '3px', textTransform: 'uppercase' }}>
              Audio File (.mp3, .wav, .m4a):
            </label>
            <input type="file" name="memoryAudioFile" accept=".mp3,.wav,.ogg,.m4a" required
              style={{ fontSize: '0.73rem', color: 'var(--text-main)', width: '100%', padding: '5px', background: 'var(--input-bg)', border: '1px solid var(--card-border)', borderRadius: '5px' }} />
          </div>
          <div>
            <label style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '3px', textTransform: 'uppercase' }}>
              Track Label / Description:
            </label>
            <input type="text" name="memoryAudioTitle" placeholder="e.g. Family Voice / Calming Hymn"
              style={{ fontSize: '0.73rem', color: 'var(--text-main)', width: '100%', padding: '6px 8px', background: 'var(--input-bg)', border: '1px solid var(--card-border)', borderRadius: '5px', outline: 'none' }} />
          </div>
          <button type="submit" className="btn personalized-submit-btn" style={{ background: '#a21caf', borderColor: '#c026d3', color: '#fff' }}>
            ♫ Upload &amp; Play Memory Audio
          </button>
        </form>

        {/* Active Track Box + Browser Waveform Preview */}
        {memoryAudioState.filename && (
          <div className="memory-audio-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AudioHeadsetIcon />
                <div>
                  <div className="memory-audio-title">{memoryAudioState.title || memoryAudioState.filename}</div>
                  <div className="memory-audio-sub">
                    {memoryAudioState.active ? 'Playing across all VR environments' : 'Muted in VR headset'}
                  </div>
                </div>
              </div>
              <span style={{
                fontSize: '0.65rem', padding: '2px 6px', borderRadius: '10px', fontWeight: 700,
                background: memoryAudioState.active ? 'var(--calm-bg)' : 'var(--pill-bg)',
                color: memoryAudioState.active ? 'var(--calm-text)' : 'var(--text-muted)',
                border: `1px solid ${memoryAudioState.active ? 'rgba(34,197,94,0.4)' : 'var(--card-border)'}`,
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
                style={{ flex: 1, fontSize: '0.72rem', padding: '5px 8px', borderRadius: '4px', fontWeight: 600, cursor: 'pointer', background: 'var(--pill-bg)', color: 'var(--text-main)', border: '1px solid var(--card-border)' }}>
                {memoryAudioState.active ? '⏸ Mute in VR' : '▶ Play in VR'}
              </button>
              <button type="button" onClick={deleteMemoryAudio}
                style={{ fontSize: '0.72rem', padding: '5px 8px', borderRadius: '4px', fontWeight: 600, cursor: 'pointer', background: 'rgba(239,68,68,0.12)', color: '#dc2626', border: '1px solid rgba(239,68,68,0.35)' }} title="Delete memory audio track">
                ✕ Delete
              </button>
            </div>
          </div>
        )}

        {audioFeedback && (
          <div style={{
            fontSize: '0.72rem', fontWeight: 600, padding: '6px 8px', borderRadius: '4px', textAlign: 'center', marginTop: '6px',
            background: audioFeedbackType === 'success' ? 'var(--calm-bg)' : audioFeedbackType === 'error' ? 'rgba(239, 68, 68, 0.14)' : 'rgba(162, 28, 175, 0.14)',
            color: audioFeedbackType === 'success' ? 'var(--calm-text)' : audioFeedbackType === 'error' ? '#dc2626' : '#a21caf',
          }}>{audioFeedback}</div>
        )}
      </div>
    </div>
  );
}
