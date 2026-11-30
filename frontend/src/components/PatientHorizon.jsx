import React, { useState, useEffect } from 'react';
import { Camera, Music, Upload, Trash2, CheckCircle2, Play, Pause, Headphones, Compass } from 'lucide-react';

export default function PatientHorizon({ onCustomUploadSuccess, onMemoryAudioChange }) {
  // Custom 360 Photo State
  const [photoFile, setPhotoFile] = useState(null);
  const [photoLabel, setPhotoLabel] = useState('');
  const [photoTier, setPhotoTier] = useState('calm');
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoStatus, setPhotoStatus] = useState(null);
  const [customList, setCustomList] = useState([]);

  // Memory Audio State
  const [audioFile, setAudioFile] = useState(null);
  const [audioTitle, setAudioTitle] = useState('');
  const [audioUploading, setAudioUploading] = useState(false);
  const [audioState, setAudioState] = useState({ active: false, title: '', audio_url: '', filename: '' });

  // Fetch memory audio state and custom environments on mount
  const fetchState = async () => {
    try {
      const audioRes = await fetch('/memory-audio');
      if (audioRes.ok) {
        const aData = await audioRes.json();
        setAudioState(aData);
        if (onMemoryAudioChange) onMemoryAudioChange(aData.active);
      }

      const envRes = await fetch('/environments');
      if (envRes.ok) {
        const eData = await envRes.json();
        setCustomList(eData.environments?.custom || []);
      }
    } catch (e) {
      console.warn('Sync error:', e);
    }
  };

  useEffect(() => {
    fetchState();
  }, []);

  // Handle Custom 360 Photo Upload
  const handlePhotoUpload = async (e) => {
    e.preventDefault();
    if (!photoFile) {
      alert('Please select a 360° photo file (.jpg, .png, .exr).');
      return;
    }

    setPhotoUploading(true);
    setPhotoStatus(null);

    const formData = new FormData();
    formData.append('file', photoFile);
    formData.append('title', photoLabel || "Patient's Veranda");
    formData.append('comfort_class', photoTier);

    try {
      const res = await fetch('/upload-panorama', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (res.ok) {
        setPhotoStatus(`Streaming "${data.scene || data.scene_name || photoLabel}" to VR headset!`);
        setPhotoFile(null);
        setPhotoLabel('');
        fetchState();
        if (onCustomUploadSuccess) onCustomUploadSuccess();
      } else {
        alert(data.detail || 'Upload failed');
      }
    } catch (err) {
      alert('Failed to upload custom photo: ' + err.message);
    } finally {
      setPhotoUploading(false);
    }
  };

  // Delete Custom Photo
  const handleDeleteCustom = async (filename) => {
    if (!confirm('Are you sure you want to delete this custom 360° photo?')) return;
    try {
      const res = await fetch(`/custom-panorama/${encodeURIComponent(filename)}`, { method: 'DELETE' });
      if (res.ok) {
        fetchState();
        alert('Custom 360° photo deleted.');
      }
    } catch (e) {
      alert('Delete failed: ' + e.message);
    }
  };

  // Stream custom photo to VR
  const handleStreamCustom = async (c) => {
    try {
      const res = await fetch('/active-environment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scene_name: c.name,
          comfort_class: c.comfort_class || 'calm',
          scene_file: c.file || c.name,
          is_custom: true,
          photo_url: c.photo_url || ''
        })
      });
      if (res.ok) {
        alert(`Now streaming "${c.label || c.name}" to VR headset.`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Handle Memory Audio Upload
  const handleAudioUpload = async (e) => {
    e.preventDefault();
    if (!audioFile) {
      alert('Please select an audio file (.mp3, .wav, .ogg, .m4a).');
      return;
    }

    setAudioUploading(true);
    const formData = new FormData();
    formData.append('file', audioFile);
    if (audioTitle) formData.append('title', audioTitle);

    try {
      const res = await fetch('/upload-memory-audio', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (res.ok) {
        setAudioState(data);
        setAudioFile(null);
        setAudioTitle('');
        if (onMemoryAudioChange) onMemoryAudioChange(true);
        alert('Memory audio track uploaded and active in VR!');
      } else {
        alert(data.detail || 'Upload failed');
      }
    } catch (err) {
      alert('Upload failed: ' + err.message);
    } finally {
      setAudioUploading(false);
    }
  };

  // Toggle Memory Audio Active / Pause
  const handleToggleAudio = async (newActive) => {
    try {
      const res = await fetch('/memory-audio/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: newActive })
      });
      if (res.ok) {
        const data = await res.json();
        setAudioState(prev => ({ ...prev, active: data.active }));
        if (onMemoryAudioChange) onMemoryAudioChange(data.active);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Delete Memory Audio Track
  const handleDeleteAudio = async () => {
    if (!confirm('Are you sure you want to delete this memory audio track?')) return;
    try {
      const res = await fetch('/memory-audio', { method: 'DELETE' });
      if (res.ok) {
        setAudioState({ active: false, filename: '', title: '', audio_url: '' });
        if (onMemoryAudioChange) onMemoryAudioChange(false);
        alert('Memory audio track deleted. Restored environment ambient soundscape.');
      }
    } catch (e) {
      alert('Delete failed: ' + e.message);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))', gap: '22px' }}>
      {/* ── CARD 1: PATIENT HORIZON (CUSTOM 360° PHOTO) ── */}
      <div style={{
        background: '#0d1629',
        border: '1px solid rgba(37, 99, 235, 0.25)',
        borderRadius: '20px',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '18px',
        boxShadow: '0 12px 28px rgba(0, 0, 0, 0.4)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #1d4ed8, #2563eb)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff'
            }}>
              <Camera size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#f8fafc', margin: 0 }}>
                Patient Horizon (Custom 360° Photo)
              </h3>
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                Upload familiar personal spaces (verandas, gardens, family courtyards)
              </span>
            </div>
          </div>
          <span style={{
            fontSize: '10.5px',
            fontWeight: '700',
            background: 'rgba(37, 99, 235, 0.2)',
            color: '#93c5fd',
            padding: '3px 10px',
            borderRadius: '10px',
            border: '1px solid rgba(59, 130, 246, 0.3)'
          }}>
            360° EQUIRECTANGULAR
          </span>
        </div>

        {/* Clinical Protocol Notice */}
        <div style={{
          background: 'rgba(37, 99, 235, 0.1)',
          border: '1px solid rgba(59, 130, 246, 0.3)',
          borderRadius: '14px',
          padding: '12px 14px',
          fontSize: '11.5px',
          color: '#93c5fd',
          lineHeight: 1.4
        }}>
          💡 <strong>Palliative Protocol:</strong> Custom patient photos default to silent ambient sound to prevent sensory mismatch. Memory audio can accompany this view.
        </div>

        {photoStatus && (
          <div style={{
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid #10b981',
            borderRadius: '12px',
            padding: '10px 14px',
            fontSize: '12px',
            fontWeight: '600',
            color: '#34d399',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <CheckCircle2 size={16} />
            {photoStatus}
          </div>
        )}

        <form onSubmit={handlePhotoUpload} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '11px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase' }}>
              Select 360° Photo File (.jpg, .png, .exr)
            </label>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.exr"
              onChange={(e) => setPhotoFile(e.target.files[0])}
              style={{
                width: '100%',
                background: 'rgba(15, 23, 42, 0.8)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                padding: '10px 14px',
                borderRadius: '12px',
                color: '#f8fafc',
                fontSize: '12px',
                marginTop: '4px',
                cursor: 'pointer'
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: '11px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase' }}>
              Environment Label
            </label>
            <input
              type="text"
              placeholder="e.g., Patient's Childhood Garden / Veranda"
              value={photoLabel}
              onChange={(e) => setPhotoLabel(e.target.value)}
              style={{
                width: '100%',
                background: 'rgba(15, 23, 42, 0.8)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                padding: '10px 14px',
                borderRadius: '12px',
                color: '#f8fafc',
                fontSize: '13px',
                marginTop: '4px'
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: '11px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase' }}>
              Target Comfort Tier
            </label>
            <select
              value={photoTier}
              onChange={(e) => setPhotoTier(e.target.value)}
              style={{
                width: '100%',
                background: '#0b1322',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                padding: '10px 14px',
                borderRadius: '12px',
                color: '#f8fafc',
                fontSize: '13px',
                marginTop: '4px'
              }}
            >
              <option value="calm">Tier 1: Deep Relaxation (Calm)</option>
              <option value="adjust">Tier 2: Sensory Recalibration (Adjust)</option>
              <option value="support">Tier 3: Grounded Sanctuary (Support)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={photoUploading}
            style={{
              width: '100%',
              padding: '14px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #1d4ed8, #2563eb)',
              border: '1px solid rgba(96, 165, 250, 0.4)',
              color: '#ffffff',
              fontSize: '13.5px',
              fontWeight: '800',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: photoUploading ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 16px rgba(37, 99, 235, 0.4)',
              marginTop: '6px'
            }}
          >
            <Upload size={17} />
            {photoUploading ? 'Uploading to VR...' : 'Upload & Stream to VR Headset ▶'}
          </button>
        </form>

        {/* Uploaded Custom Gallery List */}
        {customList && customList.length > 0 && (
          <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '11px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase' }}>
              Saved Patient Environments ({customList.length})
            </span>
            {customList.map((c, idx) => (
              <div key={idx} style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'rgba(15, 23, 42, 0.7)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: '14px',
                padding: '10px 14px'
              }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: '#ffffff' }}>{c.label || c.name}</div>
                  <div style={{ fontSize: '10.5px', color: '#64748b' }}>Custom 360° · Silent Ambient Protocol</div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => handleStreamCustom(c)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '10px',
                      background: 'rgba(37, 99, 235, 0.25)',
                      border: '1px solid rgba(59, 130, 246, 0.4)',
                      color: '#93c5fd',
                      fontSize: '11px',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    Stream
                  </button>
                  <button
                    onClick={() => handleDeleteCustom(c.file || c.name)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '10px',
                      background: 'rgba(239, 68, 68, 0.15)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      color: '#f87171',
                      cursor: 'pointer'
                    }}
                    title="Delete"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── CARD 2: MEMORY AUDIO THERAPY ── */}
      <div style={{
        background: '#0d1629',
        border: '1px solid rgba(37, 99, 235, 0.25)',
        borderRadius: '20px',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '18px',
        boxShadow: '0 12px 28px rgba(0, 0, 0, 0.4)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #1d4ed8, #2563eb)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff'
            }}>
              <Music size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#f8fafc', margin: 0 }}>
                Memory Audio Therapy
              </h3>
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                Upload personal voice recordings, prayers, or favorite music
              </span>
            </div>
          </div>
          <span style={{
            fontSize: '10.5px',
            fontWeight: '700',
            background: 'rgba(37, 99, 235, 0.2)',
            color: '#93c5fd',
            padding: '3px 10px',
            borderRadius: '10px',
            border: '1px solid rgba(59, 130, 246, 0.3)'
          }}>
            CROSS-SCENARIO AUDIO
          </span>
        </div>

        {/* Priority Banner */}
        <div style={{
          background: 'rgba(37, 99, 235, 0.1)',
          border: '1px solid rgba(59, 130, 246, 0.3)',
          borderRadius: '14px',
          padding: '12px 14px',
          fontSize: '11.5px',
          color: '#93c5fd',
          lineHeight: 1.4
        }}>
          🎵 <strong>Persistent Audio:</strong> Memory Audio persistently plays across all clinical scenarios and environments when activated.
        </div>

        {/* Active Audio Card if Present */}
        {audioState.filename && (
          <div style={{
            background: 'linear-gradient(135deg, rgba(29, 78, 216, 0.18), rgba(15, 23, 42, 0.8))',
            border: '1px solid #3b82f6',
            borderRadius: '16px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            boxShadow: '0 8px 24px rgba(37, 99, 235, 0.3)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: '14px', fontWeight: '800', color: '#ffffff' }}>
                🎶 {audioState.title || 'Personal Memory Audio Track'}
              </div>
              <span style={{
                fontSize: '10px',
                fontWeight: '800',
                padding: '3px 8px',
                borderRadius: '8px',
                background: audioState.active ? 'rgba(16, 185, 129, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                color: audioState.active ? '#34d399' : '#fbbf24',
                border: `1px solid ${audioState.active ? '#10b981' : '#f59e0b'}`
              }}>
                {audioState.active ? 'STREAMING IN VR' : 'PAUSED'}
              </span>
            </div>

            {audioState.audio_url && (
              <audio controls src={audioState.audio_url} style={{ width: '100%', height: '36px', outline: 'none' }} />
            )}

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => handleToggleAudio(!audioState.active)}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #1d4ed8, #2563eb)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                {audioState.active ? <Pause size={14} /> : <Play size={14} fill="#ffffff" />}
                {audioState.active ? 'Pause Stream' : 'Activate Stream in VR ▶'}
              </button>

              <button
                onClick={handleDeleteAudio}
                style={{
                  padding: '10px 14px',
                  borderRadius: '12px',
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#f87171',
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Trash2 size={14} />
                Delete
              </button>
            </div>
          </div>
        )}

        {/* Upload New Memory Audio Form */}
        <form onSubmit={handleAudioUpload} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '11px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase' }}>
              Choose Audio Track (.mp3, .wav, .ogg, .m4a)
            </label>
            <input
              type="file"
              accept=".mp3,.wav,.ogg,.m4a"
              onChange={(e) => setAudioFile(e.target.files[0])}
              style={{
                width: '100%',
                background: 'rgba(15, 23, 42, 0.8)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                padding: '10px 14px',
                borderRadius: '12px',
                color: '#f8fafc',
                fontSize: '12px',
                marginTop: '4px',
                cursor: 'pointer'
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: '11px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase' }}>
              Track Title / Memory Note
            </label>
            <input
              type="text"
              placeholder="e.g., Family Prayer Chant / Grandchildren Note"
              value={audioTitle}
              onChange={(e) => setAudioTitle(e.target.value)}
              style={{
                width: '100%',
                background: 'rgba(15, 23, 42, 0.8)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                padding: '10px 14px',
                borderRadius: '12px',
                color: '#f8fafc',
                fontSize: '13px',
                marginTop: '4px'
              }}
            />
          </div>

          <button
            type="submit"
            disabled={audioUploading}
            style={{
              width: '100%',
              padding: '14px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #1d4ed8, #2563eb)',
              border: '1px solid rgba(96, 165, 250, 0.4)',
              color: '#ffffff',
              fontSize: '13.5px',
              fontWeight: '800',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: audioUploading ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 16px rgba(37, 99, 235, 0.4)',
              marginTop: '6px'
            }}
          >
            <Upload size={17} />
            {audioUploading ? 'Uploading...' : 'Upload Memory Audio Track ▶'}
          </button>
        </form>
      </div>
    </div>
  );
}
