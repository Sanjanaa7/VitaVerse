import React from 'react';
import { Activity, Radio, Shield, Headphones, User, Eye, Sparkles } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, isConnected, activeEnv, memoryAudioActive }) {
  const tabs = [
    { id: 'overview', label: 'Console Overview', icon: Eye },
    { id: 'telemetry', label: 'Telemetry & AI', icon: Activity },
    { id: 'environments', label: '360° Environments', icon: Sparkles },
    { id: 'audit', label: 'Audit Trail', icon: Shield },
  ];

  return (
    <header className="glass-panel" style={{ margin: '16px 24px', padding: '12px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
      {/* Brand logo & title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <div style={{
          width: '42px',
          height: '42px',
          borderRadius: '12px',
          background: 'linear-gradient(135deg, rgba(0, 230, 118, 0.25), rgba(16, 185, 129, 0.05))',
          border: '1px solid rgba(0, 230, 118, 0.4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 0 16px rgba(0, 230, 118, 0.3)'
        }}>
          <Sparkles size={22} color="#00e676" />
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 style={{ fontSize: '18px', fontWeight: '800', letterSpacing: '-0.02em', color: '#f8fafc' }}>VitaVerse</h1>
            <span style={{ fontSize: '11px', fontWeight: '600', padding: '2px 8px', borderRadius: '9999px', background: 'rgba(0, 230, 118, 0.15)', color: '#00e676', border: '1px solid rgba(0, 230, 118, 0.3)' }}>
              CLINICAL v2.0
            </span>
          </div>
          <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>Palliative VR Biofeedback Console</p>
        </div>
      </div>

      {/* Navigation Pills */}
      <nav style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(10, 15, 12, 0.7)', padding: '4px', borderRadius: '9999px', border: '1px solid rgba(34, 49, 41, 0.6)' }}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 16px',
                borderRadius: '9999px',
                fontSize: '13px',
                fontWeight: isActive ? '600' : '500',
                color: isActive ? '#050807' : '#94a3b8',
                background: isActive ? '#00e676' : 'transparent',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: isActive ? '0 0 16px rgba(0, 230, 118, 0.4)' : 'none'
              }}
            >
              <Icon size={15} color={isActive ? '#050807' : '#94a3b8'} />
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Right Status Badges & Clinician Profile */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {/* Unity VR Sync Indicator */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 14px',
          borderRadius: '9999px',
          background: isConnected ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
          border: `1px solid ${isConnected ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
          fontSize: '12px',
          fontWeight: '600',
          color: isConnected ? '#10b981' : '#ef4444'
        }}>
          <span style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            background: isConnected ? '#00e676' : '#ef4444',
            boxShadow: isConnected ? '0 0 8px #00e676' : 'none'
          }}></span>
          <Radio size={13} />
          {isConnected ? 'Unity VR Synced' : 'VR Offline'}
        </div>

        {/* Memory Audio Active Pill */}
        {memoryAudioActive && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            borderRadius: '9999px',
            background: 'rgba(168, 85, 247, 0.15)',
            border: '1px solid rgba(168, 85, 247, 0.4)',
            fontSize: '12px',
            fontWeight: '600',
            color: '#c084fc'
          }}>
            <Headphones size={13} />
            Memory Audio
          </div>
        )}

        {/* Clinician Profile Chip */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '4px 10px 4px 6px',
          borderRadius: '9999px',
          background: 'rgba(22, 33, 27, 0.6)',
          border: '1px solid rgba(40, 60, 50, 0.6)'
        }}>
          <div style={{
            width: '28px',
            height: '28px',
            borderRadius: '50%',
            background: '#164e32',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#00e676'
          }}>
            <User size={15} />
          </div>
          <span style={{ fontSize: '13px', fontWeight: '600', color: '#e2e8f0' }}>Clinician Console</span>
        </div>
      </div>
    </header>
  );
}
