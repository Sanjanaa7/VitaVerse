import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import PatientDossier from './components/PatientDossier';
import BiomarkerAnalyticsChart from './components/BiomarkerAnalyticsChart';
import TelemetryGauges from './components/TelemetryGauges';
import EnvironmentMatrix from './components/EnvironmentMatrix';
import PatientHorizon from './components/PatientHorizon';
import ShapWaterfall from './components/ShapWaterfall';
import SessionAuditLog from './components/SessionAuditLog';
import { Activity, ShieldCheck, Search, Clock, Cpu } from 'lucide-react';

export default function App() {
  // Navigation State: 'patient-telemetry', 'environments-profiles', 'horizon-audio', 'audit-trail'
  const [activeTab, setActiveTab] = useState('patient-telemetry');

  // Biomarker sliders state
  const [spo2, setSpo2] = useState(98.0);
  const [heartRate, setHeartRate] = useState(68.0);
  const [hrv, setHrv] = useState(75.0);

  // System & Connection State
  const [loading, setLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(true);
  const [activeEnv, setActiveEnv] = useState({ scene_name: 'Pool', comfort_class: 'calm' });
  const [prediction, setPrediction] = useState(null);
  const [memoryAudioActive, setMemoryAudioActive] = useState(false);
  const [currentTime, setCurrentTime] = useState('');

  // Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + 
        ', ' + 
        now.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Poll Active Environment every 1.2s (syncs with Unity VR)
  const fetchActiveEnvironment = async () => {
    try {
      const res = await fetch('/active-environment');
      if (res.ok) {
        const data = await res.json();
        setActiveEnv(data);
        setIsConnected(true);
        if (data.memory_audio_active !== undefined) {
          setMemoryAudioActive(data.memory_audio_active);
        }
      } else {
        setIsConnected(false);
      }
    } catch (err) {
      setIsConnected(false);
    }
  };

  useEffect(() => {
    fetchActiveEnvironment();
    handleAnalyze();
    const interval = setInterval(fetchActiveEnvironment, 1200);
    return () => clearInterval(interval);
  }, []);

  // Analyze Vitals & Stream to VR Headset
  const handleAnalyze = async (s = spo2, h = heartRate, v = hrv) => {
    setLoading(true);
    try {
      const payload = {
        spo2: parseFloat(s),
        heart_rate: parseFloat(h),
        hrv: parseFloat(v)
      };

      const res = await fetch('/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const data = await res.json();
        setPrediction(data);
        setActiveEnv({ scene_name: data.scene, comfort_class: data.comfort_class });
      }
    } catch (err) {
      console.warn('Prediction sync error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Reset to Defaults
  const handleReset = () => {
    setSpo2(98.0);
    setHeartRate(68.0);
    setHrv(75.0);
    handleAnalyze(98.0, 68.0, 75.0);
  };

  // Select Preset Scenario (Tab 2)
  const handleScenarioSelect = (num) => {
    if (num === 1) {
      setSpo2(98.0);
      setHeartRate(68.0);
      setHrv(75.0);
      handleAnalyze(98.0, 68.0, 75.0);
    } else if (num === 2) {
      setSpo2(94.5);
      setHeartRate(88.0);
      setHrv(38.0);
      handleAnalyze(94.5, 88.0, 38.0);
    } else if (num === 3) {
      setSpo2(91.0);
      setHeartRate(112.0);
      setHrv(19.0);
      handleAnalyze(91.0, 112.0, 19.0);
    }
  };

  // Manual Environment Stream Override (Tab 2)
  const handleSelectEnvironment = async (sceneKey, tier) => {
    try {
      const res = await fetch('/active-environment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scene_name: sceneKey,
          comfort_class: tier
        })
      });
      if (res.ok) {
        await fetchActiveEnvironment();
      }
    } catch (err) {
      console.error('Failed to set environment:', err);
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'radial-gradient(circle at 10% 20%, #0d1527 0%, #080d1a 90%)', color: '#f8fafc' }}>
      {/* ── 1. Left Vertical Navigation Rail ── */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isConnected={isConnected}
        activeEnv={activeEnv}
        memoryAudioActive={memoryAudioActive}
      />

      {/* ── 2. Main Clinical Viewport ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflowY: 'auto' }}>
        {/* Top Header Bar (Matching Reference Picture) */}
        <header style={{
          padding: '18px 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(37, 99, 235, 0.2)',
          background: 'rgba(9, 14, 26, 0.8)',
          backdropFilter: 'blur(16px)',
          position: 'sticky',
          top: 0,
          zIndex: 30
        }}>
          {/* Search Pill */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            background: '#0d1629',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '9999px',
            padding: '10px 20px',
            width: '420px',
            boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.3)'
          }}>
            <Search size={16} color="#64748b" />
            <input
              type="text"
              placeholder="Search patient vitals, 360° environments, or protocols..."
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: '#f8fafc',
                fontSize: '13px',
                width: '100%'
              }}
            />
          </div>

          {/* Right Header Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {/* Live Clock Pill */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: '#0d1629',
              border: '1px solid rgba(37, 99, 235, 0.3)',
              borderRadius: '9999px',
              padding: '8px 18px',
              fontSize: '12px',
              fontWeight: '700',
              color: '#60a5fa'
            }}>
              <Clock size={14} />
              <span>{currentTime || '14:02 PM • Nov 30, 2026'}</span>
            </div>

            {/* Clinician Profile Capsule (Matching Reference Picture) */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              background: '#0d1629',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '9999px',
              padding: '6px 16px 6px 8px',
              boxShadow: '0 8px 20px rgba(0, 0, 0, 0.4)'
            }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #1d4ed8, #2563eb)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: '800',
                fontSize: '13px',
                color: '#ffffff',
                border: '2px solid rgba(255, 255, 255, 0.15)'
              }}>
                CT
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '12.5px', fontWeight: '800', color: '#f8fafc' }}>
                  Dr. C. Thyagarajan
                </span>
                <span style={{ fontSize: '10.5px', color: '#94a3b8' }}>
                  Lead Clinician • Palliative Unit
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Viewport Content */}
        <main style={{ padding: '28px 32px 40px 32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* ══════════════════════════════════════════════════════════════════
              TAB 1: PATIENT DETAILS, BIOFEEDBACK TELEMETRY, AI COMFORT & SHAP
             ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'patient-telemetry' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              {/* 1. Patient Details & Welcome Tab */}
              <PatientDossier />

              {/* 2. Middle Grid: Telemetry Gauges + Health Statistics Chart */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))', gap: '22px', alignItems: 'start' }}>
                {/* Left: Biofeedback Telemetry Controls */}
                <TelemetryGauges
                  spo2={spo2}
                  setSpo2={setSpo2}
                  heartRate={heartRate}
                  setHeartRate={setHeartRate}
                  hrv={hrv}
                  setHrv={setHrv}
                  onAnalyze={() => handleAnalyze(spo2, heartRate, hrv)}
                  onReset={handleReset}
                  loading={loading}
                />

                {/* Right: Autonomic Stability Chart & AI Assessment */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                  <BiomarkerAnalyticsChart
                    currentSpo2={spo2}
                    currentHr={heartRate}
                    currentHrv={hrv}
                  />

                  {/* AI Comfort Assessment Card */}
                  {prediction && (
                    <div style={{
                      background: 'linear-gradient(135deg, #0e1c38 0%, #122449 100%)',
                      border: '1px solid rgba(37, 99, 235, 0.35)',
                      borderRadius: '20px',
                      padding: '22px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px',
                      boxShadow: '0 12px 28px rgba(0, 0, 0, 0.4)'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#ffffff', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Cpu size={18} color="#60a5fa" />
                            AI Comfort Assessment
                          </h3>
                          <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                            Random Forest Classifier Decision
                          </span>
                        </div>
                        <span style={{
                          fontSize: '11px',
                          fontWeight: '800',
                          padding: '4px 12px',
                          borderRadius: '10px',
                          background: prediction.comfort_class === 'calm' ? 'rgba(16, 185, 129, 0.2)' : prediction.comfort_class === 'adjust' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(139, 92, 246, 0.2)',
                          color: prediction.comfort_class === 'calm' ? '#34d399' : prediction.comfort_class === 'adjust' ? '#fbbf24' : '#c084fc',
                          border: `1px solid ${prediction.comfort_class === 'calm' ? '#10b981' : prediction.comfort_class === 'adjust' ? '#f59e0b' : '#8b5cf6'}`
                        }}>
                          {prediction.comfort_class.toUpperCase()} TIER
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div style={{
                          width: '50px',
                          height: '50px',
                          borderRadius: '14px',
                          background: 'rgba(255, 255, 255, 0.05)',
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '22px'
                        }}>
                          {prediction.comfort_class === 'calm' ? '🌊' : prediction.comfort_class === 'adjust' ? '🌅' : '🏡'}
                        </div>
                        <div>
                          <div style={{ fontSize: '16px', fontWeight: '800', color: '#ffffff' }}>
                            Target VR Scene: {prediction.scene}
                          </div>
                          <div style={{ fontSize: '11.5px', color: '#94a3b8' }}>
                            Model Confidence: <strong style={{ color: '#60a5fa' }}>{(prediction.confidence * 100).toFixed(1)}%</strong>
                          </div>
                        </div>
                      </div>

                      <p style={{ fontSize: '12px', color: '#cbd5e1', margin: 0, lineHeight: 1.4, background: 'rgba(15, 23, 42, 0.6)', padding: '10px 14px', borderRadius: '12px' }}>
                        {prediction.scene_description}
                      </p>
                    </div>
                  )}

                  {/* Explainable AI (SHAP Attribution) */}
                  <ShapWaterfall prediction={prediction} />
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              TAB 2: CLINICAL 360° VR THERAPEUTIC ENVIRONMENTS & PATIENT PROFILES
             ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'environments-profiles' && (
            <EnvironmentMatrix
              activeEnv={activeEnv}
              onSelectEnvironment={handleSelectEnvironment}
              onScenarioSelect={handleScenarioSelect}
              isStreamingCustom={activeEnv?.is_custom}
            />
          )}

          {/* ══════════════════════════════════════════════════════════════════
              TAB 3: PATIENT HORIZON & MEMORY AUDIO THERAPY
             ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'horizon-audio' && (
            <PatientHorizon
              onCustomUploadSuccess={() => fetchActiveEnvironment()}
              onMemoryAudioChange={(active) => setMemoryAudioActive(active)}
            />
          )}

          {/* ══════════════════════════════════════════════════════════════════
              TAB 4: CLINICAL AUDIT TRAIL ONLY
             ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'audit-trail' && (
            <SessionAuditLog />
          )}
        </main>

        {/* Footer */}
        <footer style={{
          marginTop: 'auto',
          padding: '16px 32px',
          textAlign: 'center',
          borderTop: '1px solid rgba(37, 99, 235, 0.2)',
          fontSize: '11.5px',
          color: '#64748b'
        }}>
          VitaVerse Clinical Biofeedback Console · Executive Navy Edition · Dual-Screen VR Architecture
        </footer>
      </div>
    </div>
  );
}
