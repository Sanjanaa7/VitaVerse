import React from 'react';

export function ClinicalHeartIcon({ hr }) {
  const speed = (60 / Math.max(30, hr)).toFixed(2);
  return (
    <div className="medical-icon-wrapper" style={{ '--pulse-speed': `${speed}s` }}>
      <svg viewBox="0 0 24 24" width="22" height="22" className="clinical-heart-svg">
        <defs>
          <linearGradient id="hrGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fb7185" />
            <stop offset="50%" stopColor="#f43f5e" />
            <stop offset="100%" stopColor="#be123c" />
          </linearGradient>
        </defs>
        <path d="M9 3 C9 1.5, 11 1.5, 11 3 L11 6 L9 6 Z" fill="#fda4af" />
        <path d="M12.5 3.5 C12.5 2, 14.5 2, 14.5 3.5 L14.5 6.5 L12.5 6.5 Z" fill="#fda4af" opacity="0.9" />
        <path
          d="M12 21.5 C11 20.8, 3 15, 3 9 C3 5.5, 5.8 3.8, 9 4.2 C10.5 4.4, 11.4 5.2, 12 6 C12.6 5.2, 13.5 4.4, 15 4.2 C18.2 3.8, 21 5.5, 21 9 C21 15, 13 20.8, 12 21.5 Z"
          fill="url(#hrGrad)"
        />
        <path d="M12 8 C11.5 12, 11 16, 12 19" stroke="rgba(255,255,255,0.35)" strokeWidth="1" strokeLinecap="round" fill="none" />
      </svg>
      <svg viewBox="0 0 54 18" width="50" height="16" className="ecg-trace-svg">
        <path d="M 0 9 L 14 9 L 17 4 L 21 15 L 25 2 L 29 13 L 33 9 L 54 9" fill="none" stroke="#fb7185" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export function ClinicalOxygenIcon() {
  return (
    <div className="medical-icon-wrapper">
      <svg viewBox="0 0 24 24" width="22" height="22" className="clinical-o2-svg">
        <defs>
          <linearGradient id="o2Grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>
        </defs>
        <ellipse cx="11" cy="12" rx="9" ry="5.5" fill="none" stroke="rgba(56, 189, 248, 0.45)" strokeWidth="1" transform="rotate(-28 11 12)" />
        <circle cx="11" cy="12" r="6.8" fill="url(#o2Grad)" />
        <circle cx="9.2" cy="10" r="2" fill="rgba(255,255,255,0.6)" />
        <text x="11" y="14.8" textAnchor="middle" fontSize="8" fontWeight="900" fill="#ffffff" fontFamily="-apple-system, sans-serif">O</text>
        <circle cx="19.5" cy="16.5" r="3.8" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="1" />
        <text x="19.5" y="19" textAnchor="middle" fontSize="5.5" fontWeight="900" fill="#38bdf8" fontFamily="-apple-system, sans-serif">2</text>
      </svg>
      <svg viewBox="0 0 54 18" width="50" height="16" className="ppg-trace-svg">
        <path d="M 0 13 Q 8 13 12 5 Q 15 2 18 7 Q 21 12 24 10 Q 28 8 33 13 L 54 13" fill="none" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export function ClinicalHrvIcon() {
  return (
    <div className="medical-icon-wrapper">
      <svg viewBox="0 0 24 24" width="22" height="22" className="clinical-hrv-svg">
        <defs>
          <linearGradient id="hrvGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
        </defs>
        <circle cx="12" cy="12" r="10" fill="none" stroke="rgba(52, 211, 153, 0.3)" strokeWidth="1.2" strokeDasharray="2 2" />
        <path d="M 4 13 L 8 13 L 10 7 L 13 18 L 15 5 L 17 15 L 19 13 L 20 13" fill="none" stroke="url(#hrvGrad)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <svg viewBox="0 0 54 18" width="50" height="16" className="hrv-trace-svg">
        <path d="M 0 11 C 9 5, 16 15, 25 9 C 34 3, 42 15, 54 10" fill="none" stroke="#34d399" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function NavTelemetryIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-svg-icon">
      <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
      <path d="M6 10l2 2 3-4 3 4 2-2" />
    </svg>
  );
}

export function NavEnvironmentsIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-svg-icon">
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

export function NavPersonalizedIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-svg-icon">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  );
}

export function NavAuditIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-svg-icon">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <polyline points="9 11 11 13 15 9" />
    </svg>
  );
}

export function NavWorldGenIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-svg-icon">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

export function AudioSpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  );
}

export function AudioHeadsetIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#f0abfc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
      <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
    </svg>
  );
}
