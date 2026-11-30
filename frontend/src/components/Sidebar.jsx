import React from 'react';
import { 
  User, 
  Compass, 
  Music, 
  ShieldAlert, 
  Activity, 
  CheckCircle2, 
  Sparkles,
  Layers
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, isConnected, activeEnv, memoryAudioActive }) {
  const navTabs = [
    { 
      id: 'patient-telemetry', 
      label: 'Patient Telemetry & AI', 
      subtitle: 'Biofeedback, AI & SHAP',
      icon: User 
    },
    { 
      id: 'environments-profiles', 
      label: 'Profiles & VR Scenes', 
      subtitle: 'Simulated Profiles & 360° VR',
      icon: Compass 
    },
    { 
      id: 'horizon-audio', 
      label: '360° Photo & Audio', 
      subtitle: 'Custom Photo & Memory Audio',
      icon: Music,
      badge: memoryAudioActive ? 'Playing' : null
    },
    { 
      id: 'audit-trail', 
      label: 'Clinical Session Log', 
      subtitle: 'Telemetry Audit Trail with Date',
      icon: ShieldAlert 
    },
  ];

  return (
    <aside style={{
      width: '280px',
      minWidth: '280px',
      background: 'linear-gradient(180deg, #090e1a 0%, #0c1426 100%)',
      borderRight: '1px solid rgba(37, 99, 235, 0.2)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '24px 16px',
      height: '100vh',
      position: 'sticky',
      top: 0,
      zIndex: 40,
      boxShadow: '4px 0 24px rgba(0, 0, 0, 0.5)'
    }}>
      {/* Brand Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '0 8px', marginBottom: '28px' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, #1d4ed8, #2563eb)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 18px rgba(37, 99, 235, 0.45)',
            border: '1px solid rgba(255, 255, 255, 0.15)'
          }}>
            <Activity size={24} color="#ffffff" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '18px', fontWeight: '800', letterSpacing: '-0.02em', color: '#f8fafc' }}>
                VitaVerse
              </span>
              <span style={{
                fontSize: '9px',
                fontWeight: '800',
                background: 'rgba(37, 99, 235, 0.3)',
                color: '#60a5fa',
                padding: '2px 6px',
                borderRadius: '6px',
                border: '1px solid rgba(59, 130, 246, 0.4)'
              }}>
                VR CLINIC
              </span>
            </div>
            <p style={{ fontSize: '11px', color: '#94a3b8', margin: 0 }}>
              Palliative Care Console
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {navTabs.map((tab) => {
            const IconComponent = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  padding: '13px 16px',
                  borderRadius: '16px',
                  background: isActive 
                    ? 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)' 
                    : 'transparent',
                  border: isActive 
                    ? '1px solid rgba(96, 165, 250, 0.4)' 
                    : '1px solid transparent',
                  color: isActive ? '#ffffff' : '#94a3b8',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: isActive ? '0 8px 24px rgba(37, 99, 235, 0.45)' : 'none',
                  position: 'relative'
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                    e.currentTarget.style.color = '#e2e8f0';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color = '#94a3b8';
                  }
                }}
              >
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '11px',
                  background: isActive ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 0.03)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: isActive ? '#ffffff' : '#60a5fa'
                }}>
                  <IconComponent size={19} />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '13px', fontWeight: isActive ? '800' : '600', color: isActive ? '#ffffff' : '#f1f5f9' }}>
                    {tab.label}
                  </div>
                  <div style={{ fontSize: '10.5px', color: isActive ? '#dbeafe' : '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {tab.subtitle}
                  </div>
                </div>

                {tab.badge && (
                  <span style={{
                    fontSize: '9.5px',
                    fontWeight: '800',
                    background: '#10b981',
                    color: '#ffffff',
                    padding: '2px 7px',
                    borderRadius: '9999px',
                    boxShadow: '0 0 10px rgba(16, 185, 129, 0.5)'
                  }}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Status Card */}
      <div style={{
        background: 'rgba(15, 23, 42, 0.7)',
        border: '1px solid rgba(37, 99, 235, 0.25)',
        borderRadius: '16px',
        padding: '14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '11px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase' }}>
            Dual-Screen Sync
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: isConnected ? '#10b981' : '#f59e0b',
              boxShadow: isConnected ? '0 0 8px #10b981' : 'none'
            }} />
            <span style={{ fontSize: '11px', fontWeight: '800', color: isConnected ? '#34d399' : '#fbbf24' }}>
              {isConnected ? 'LIVE <= 1.2s' : 'OFFLINE'}
            </span>
          </div>
        </div>

        <div style={{ fontSize: '11px', color: '#cbd5e1' }}>
          Current VR Scene: <strong style={{ color: '#60a5fa' }}>{activeEnv?.scene_name || 'Pool'}</strong>
        </div>
      </div>
    </aside>
  );
}
