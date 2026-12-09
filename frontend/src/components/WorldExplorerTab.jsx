import React, { useState, useRef, useEffect } from 'react';

function encodeWavPcm16(samples, sampleRate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([view], { type: 'audio/wav' });
}

function downsampleBuffer(buffer, inRate, outRate) {
  if (outRate >= inRate) return buffer;
  const ratio = inRate / outRate;
  const newLen = Math.round(buffer.length / ratio);
  const res = new Float32Array(newLen);
  for (let i = 0; i < newLen; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(buffer.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      sum += buffer[j];
      count++;
    }
    res[i] = count ? sum / count : 0;
  }
  return res;
}

export default function WorldExplorerTab({ onWorldGenerated }) {
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState('auto');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const cancelMicRef = useRef(null);

  // Latest generated world + 360° panner
  const [worldResult, setWorldResult] = useState(null);
  const [panPx, setPanPx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [startX, setStartX] = useState(0);

  const stopRecording = (shouldSend = false) => {
    if (cancelMicRef.current) {
      cancelMicRef.current(shouldSend);
      cancelMicRef.current = null;
    }
    setRecording(false);
    setMicLevel(0);
  };

  useEffect(() => {
    return () => stopRecording(false);
  }, []);

  const generateWorld = async (targetPrompt = prompt) => {
    const clean = (targetPrompt || '').trim();
    if (!clean) return;

    setLoading(true);
    setErrorMsg('');
    setStatusMsg(`Searching OpenStreetMap & generating 360° VR world for "${clean}"...`);

    try {
      const res = await fetch('/generate-vr-world', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: clean, mood: 'calm_day', mode, comfort_class: 'calm' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.detail || 'Could not generate location.');
        setStatusMsg('');
        return;
      }
      setWorldResult(data);
      setPanPx(0);
      setStatusMsg(data.message);
      if (onWorldGenerated) onWorldGenerated(data);
    } catch (err) {
      setErrorMsg('Network error while generating VR world: ' + err.message);
      setStatusMsg('');
    } finally {
      setLoading(false);
    }
  };

  const handleSpeakLocation = async () => {
    if (recording) {
      stopRecording(true);
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMsg('Microphone permission is unavailable in this browser view. Type the location below.');
      return;
    }

    setErrorMsg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') await ctx.resume();

      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      const zeroGain = ctx.createGain();
      zeroGain.gain.value = 0;

      const chunks = [];
      let finished = false;
      setRecording(true);
      setStatusMsg('Listening (4s)... Say any place e.g. "I want to go to Anna Centenary Library, Chennai"');

      processor.onaudioprocess = (e) => {
        if (finished) return;
        const data = e.inputBuffer.getChannelData(0);
        chunks.push(new Float32Array(data));
        let peak = 0;
        for (let i = 0; i < data.length; i += 4) {
          const v = Math.abs(data[i]);
          if (v > peak) peak = v;
        }
        setMicLevel(Math.min(100, Math.round(peak * 650)));
      };

      source.connect(processor);
      processor.connect(zeroGain);
      zeroGain.connect(ctx.destination);

      const finishCapture = async (shouldSend) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        try { processor.disconnect(); } catch (e) {}
        try { zeroGain.disconnect(); } catch (e) {}
        try { source.disconnect(); } catch (e) {}
        stream.getTracks().forEach((t) => t.stop());
        const sampleRate = ctx.sampleRate || 44100;
        try { await ctx.close(); } catch (e) {}
        cancelMicRef.current = null;
        setMicLevel(0);
        setRecording(false);

        if (!shouldSend) return;
        const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
        if (totalLen === 0) {
          setErrorMsg('No audio captured. Please speak closer or type the place.');
          return;
        }
        const merged = new Float32Array(totalLen);
        let pos = 0;
        for (const c of chunks) {
          merged.set(c, pos);
          pos += c.length;
        }
        const downsampled = downsampleBuffer(merged, sampleRate, 16000);
        const wavBlob = encodeWavPcm16(downsampled, 16000);
        const formData = new FormData();
        formData.append('file', wavBlob, 'place_voice.wav');

        setStatusMsg('Transcribing speech...');
        try {
          const res = await fetch('/voice-transcribe', { method: 'POST', body: formData });
          const data = await res.json();
          if (data.status === 'success' && data.transcript) {
            setPrompt(data.transcript);
            await generateWorld(data.transcript);
          } else {
            setErrorMsg(data.message || 'Could not understand speech. Try speaking clearly or type below.');
            setStatusMsg('');
          }
        } catch (err) {
          setErrorMsg('Speech transcription error.');
          setStatusMsg('');
        }
      };

      const timer = setTimeout(() => finishCapture(true), 4000);
      cancelMicRef.current = finishCapture;
    } catch (err) {
      setRecording(false);
      setErrorMsg(`Microphone blocked (${err?.name || 'permission'}). Allow mic or type the place below.`);
    }
  };

  const geo = worldResult?.geo;
  const osmEmbedUrl = geo
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${geo.lon - 0.012}%2C${geo.lat - 0.008}%2C${geo.lon + 0.012}%2C${geo.lat + 0.008}&layer=mapnik&marker=${geo.lat}%2C${geo.lon}`
    : null;
  const compassDeg = Math.round(((((-panPx) / 4) % 360) + 360) % 360);

  return (
    <>
      {/* Top Card: Voice & Location Input */}
      <div className="card">
        <div className="card-head">
          <span className="card-title">Voice &amp; Real-World 360° VR Explorer</span>
          <span className="card-tag">Free OpenStreetMap + Wikimedia + AI 360°</span>
        </div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
          Speak or type any real-world location (e.g., <strong>&ldquo;I want to go to Anna Centenary Library, Chennai&rdquo;</strong>). VitaVerse pins it on the live map, fetches real location photos/360° views, or generates a seamless 360° environment and streams it silently to the VR headset (Memory Audio Therapy plays only if enabled in Tab 3).
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            generateWorld(prompt);
          }}
          className="worldgen-form-row"
        >
          <button
            type="button"
            className={`btn-mic-action ${recording ? 'listening' : ''}`}
            disabled={loading}
            onClick={handleSpeakLocation}
            title="Click and speak any location (4s or click again to send immediately)"
          >
            {recording ? '⏹ Stop & Go' : '🎙️ Speak Place'}
          </button>

          <input
            type="text"
            className="modal-input worldgen-input"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='Say or type: e.g. "Anna Centenary Library, Chennai", "Marina Beach", "Munnar hills"...'
            required
          />

          <select
            className="voice-mic-select"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            title="Panorama source strategy"
          >
            <option value="auto">Auto (Real 360° + AI)</option>
            <option value="ai_only">AI 360° Custom View</option>
            <option value="real_only">Real 360° Only</option>
          </select>

          <button type="submit" className="btn btn-primary worldgen-submit-btn" disabled={loading || recording}>
            {loading ? '⏳ Building 360°...' : '🌍 Visit in VR ▶'}
          </button>
        </form>

        {recording && (
          <div className="mic-level-track" style={{ marginTop: '10px' }}>
            <div className="mic-level-fill" style={{ width: `${micLevel}%` }} />
          </div>
        )}

        {statusMsg && (
          <div className="worldgen-status-banner ok">{statusMsg}</div>
        )}
        {errorMsg && (
          <div className="worldgen-status-banner err">{errorMsg}</div>
        )}
      </div>

      {/* Bottom 2-Column Preview: Live Real-World Map + 360° VR Viewer */}
      <div className="panel-grid-2col">
        {/* Left: Real-World OpenStreetMap */}
        <div className="card">
          <div className="card-head">
            <span className="card-title">Real-World Map Location</span>
            <span className="card-tag">{geo ? `${geo.lat.toFixed(4)}, ${geo.lon.toFixed(4)}` : 'OpenStreetMap'}</span>
          </div>

          {osmEmbedUrl ? (
            <>
              <iframe
                title="OpenStreetMap Real-World Pin"
                src={osmEmbedUrl}
                className="worldgen-map-frame"
                loading="lazy"
              />
              <div style={{ marginTop: '10px', fontSize: '0.76rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                <strong style={{ color: 'var(--text-main)' }}>{geo.name}:</strong> {geo.display_name}
              </div>
            </>
          ) : (
            <div className="worldgen-placeholder">
              Speak or enter a real-world place above to pin it on OpenStreetMap.
            </div>
          )}
        </div>

        {/* Right: 360° Browser Panorama Preview */}
        <div className="card">
          <div className="card-head">
            <span className="card-title">
              360° VR Preview {worldResult ? `— ${worldResult.display_name}` : ''}
            </span>
            <span className="card-tag">
              {worldResult ? `Drag to Pan · ${compassDeg}°` : 'VR Ready'}
            </span>
          </div>

          {worldResult ? (
            <>
              <div
                className="pano-preview-box"
                style={{
                  height: '280px',
                  backgroundImage: `url(/static/uploads/${worldResult.file})`,
                  backgroundPosition: `${panPx}px 50%`,
                }}
                onMouseDown={(e) => {
                  e.preventDefault();
                  setDragging(true);
                  setStartX(e.clientX);
                }}
                onMouseUp={() => setDragging(false)}
                onMouseLeave={() => setDragging(false)}
                onMouseMove={(e) => {
                  if (!dragging) return;
                  const dx = e.clientX - startX;
                  setStartX(e.clientX);
                  setPanPx((p) => p + dx * 1.4);
                }}
                onTouchStart={(e) => {
                  setDragging(true);
                  setStartX(e.touches[0].clientX);
                }}
                onTouchEnd={() => setDragging(false)}
                onTouchMove={(e) => {
                  if (!dragging) return;
                  const dx = e.touches[0].clientX - startX;
                  setStartX(e.touches[0].clientX);
                  setPanPx((p) => p + dx * 1.4);
                }}
              >
                <div className="pano-overlay">
                  <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>🌍 {worldResult.display_name}</div>
                  <div style={{ fontSize: '0.74rem', color: '#cbd5e1' }}>
                    Source: {worldResult.source} · Drag horizontally to inspect 360°
                  </div>
                </div>
              </div>
              <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.76rem' }}>
                <span style={{ color: 'var(--calm-text)', fontWeight: 700 }}>● Now Streaming Inside Unity VR Headset</span>
                <span style={{ color: 'var(--text-dim)' }}>{worldResult.file}</span>
              </div>
            </>
          ) : (
            <div className="worldgen-placeholder">
              Generated or real-world 360° panorama will appear here and auto-stream to Unity VR.
            </div>
          )}
        </div>
      </div>
    </>
  );
}
