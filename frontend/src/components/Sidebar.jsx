import React from 'react';
import {
  NavTelemetryIcon,
  NavEnvironmentsIcon,
  NavPersonalizedIcon,
  NavAuditIcon,
  NavWorldGenIcon,
} from './MedicalIcons';

export default function Sidebar({ activeTab, setActiveTab, wsConnected }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="cross-icon">✚</div>
        <div>
          <div className="brand-title">VitaVerse</div>
          <div className="brand-sub">Clinical VR Console</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <button className={`nav-tab ${activeTab === 'tab-telemetry' ? 'active' : ''}`} onClick={() => setActiveTab('tab-telemetry')}>
          <span className="nav-icon"><NavTelemetryIcon /></span>
          <div className="nav-text">
            <span className="nav-title">Telemetry &amp; AI</span>
            <span className="nav-sub">Biofeedback &amp; SHAP</span>
          </div>
        </button>
        <button className={`nav-tab ${activeTab === 'tab-environments' ? 'active' : ''}`} onClick={() => setActiveTab('tab-environments')}>
          <span className="nav-icon"><NavEnvironmentsIcon /></span>
          <div className="nav-text">
            <span className="nav-title">Scenarios &amp; VR</span>
            <span className="nav-sub">Profiles &amp; 360° Scenes</span>
          </div>
        </button>
        <button className={`nav-tab ${activeTab === 'tab-personalized' ? 'active' : ''}`} onClick={() => setActiveTab('tab-personalized')}>
          <span className="nav-icon"><NavPersonalizedIcon /></span>
          <div className="nav-text">
            <span className="nav-title">Personalized Therapy</span>
            <span className="nav-sub">Custom 360° &amp; Audio</span>
          </div>
        </button>
        <button className={`nav-tab ${activeTab === 'tab-audit' ? 'active' : ''}`} onClick={() => setActiveTab('tab-audit')}>
          <span className="nav-icon"><NavAuditIcon /></span>
          <div className="nav-text">
            <span className="nav-title">Session Audit Log</span>
            <span className="nav-sub">PostgreSQL Audit Trail</span>
          </div>
        </button>
        <button className={`nav-tab ${activeTab === 'tab-worldgen' ? 'active' : ''}`} onClick={() => setActiveTab('tab-worldgen')}>
          <span className="nav-icon"><NavWorldGenIcon /></span>
          <div className="nav-text">
            <span className="nav-title">AI Map &amp; 360° World</span>
            <span className="nav-sub">Voice &amp; Real-World VR</span>
          </div>
        </button>
      </nav>

      <div className="sidebar-footer">
        <div className="meta-pill status-live" style={{ width: '100%', justifyContent: 'center' }}>
          <span className="live-pulse" style={{ background: wsConnected ? '#34d399' : '#fbbf24' }}></span>
          <span>{wsConnected ? 'WS Sync: <50ms' : 'HTTP Sync: 1.2s'}</span>
        </div>
        <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', textAlign: 'center', marginTop: '8px' }}>
          Palliative Dual-Screen Protocol
        </div>
      </div>
    </aside>
  );
}
