import React from 'react';
import { User, Clock, Stethoscope, Sparkles } from 'lucide-react';

export default function PatientDossier() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* 1. Welcome Banner Tab */}
      <div style={{
        background: 'linear-gradient(135deg, #0e1c38 0%, #122449 60%, #173266 100%)',
        border: '1px solid rgba(59, 130, 246, 0.35)',
        borderRadius: '20px',
        padding: '22px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px',
        boxShadow: '0 12px 30px rgba(0, 0, 0, 0.45)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <Sparkles size={18} color="#60a5fa" />
            <span style={{ fontSize: '11px', fontWeight: '800', letterSpacing: '0.8px', color: '#60a5fa', textTransform: 'uppercase' }}>
              Welcome Tab · Clinical Biofeedback Protocol
            </span>
          </div>
          <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#ffffff', margin: 0 }}>
            Welcome to VitaVerse Clinician Console
          </h2>
          <p style={{ fontSize: '12.5px', color: '#93c5fd', margin: '4px 0 0 0' }}>
            Closed-loop adaptive Virtual Reality therapy tailored for palliative comfort and autonomic stabilization.
          </p>
        </div>

        <div style={{
          padding: '8px 18px',
          borderRadius: '9999px',
          background: 'rgba(16, 185, 129, 0.15)',
          border: '1px solid rgba(16, 185, 129, 0.35)',
          color: '#34d399',
          fontSize: '12px',
          fontWeight: '700',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }} />
          Active Palliative Session
        </div>
      </div>

      {/* 2. Patient Details Card (Name, Age, Room, Doctor / Nurse Name Placeholders) */}
      <div style={{
        background: '#0d1629',
        border: '1px solid rgba(37, 99, 235, 0.25)',
        borderRadius: '20px',
        padding: '22px 26px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        boxShadow: '0 12px 28px rgba(0, 0, 0, 0.4)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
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
              <User size={22} />
            </div>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#f8fafc', margin: 0 }}>
                Patient Clinical Dossier & Identification
              </h3>
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                Electronic Palliative Record (Configured Placeholders)
              </span>
            </div>
          </div>
          <span style={{
            fontSize: '11px',
            fontWeight: '700',
            background: 'rgba(37, 99, 235, 0.2)',
            color: '#93c5fd',
            padding: '4px 12px',
            borderRadius: '12px',
            border: '1px solid rgba(59, 130, 246, 0.3)'
          }}>
            PLACEHOLDER PROFILE
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
          {/* Patient Name */}
          <div style={{ background: 'rgba(15, 23, 42, 0.8)', padding: '14px 16px', borderRadius: '14px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
            <span style={{ fontSize: '10px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
              PATIENT NAME
            </span>
            <div style={{ fontSize: '16px', fontWeight: '800', color: '#ffffff', marginTop: '3px' }}>
              Eleanor Vance
            </div>
            <span style={{ fontSize: '11px', color: '#60a5fa', fontWeight: '600' }}>ID: #PV-4092</span>
          </div>

          {/* Age & Gender */}
          <div style={{ background: 'rgba(15, 23, 42, 0.8)', padding: '14px 16px', borderRadius: '14px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
            <span style={{ fontSize: '10px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
              PATIENT AGE & GENDER
            </span>
            <div style={{ fontSize: '16px', fontWeight: '800', color: '#ffffff', marginTop: '3px' }}>
              68 Years
            </div>
            <span style={{ fontSize: '11px', color: '#94a3b8' }}>Female • Palliative Protocol</span>
          </div>

          {/* Room / Bed Number */}
          <div style={{ background: 'rgba(15, 23, 42, 0.8)', padding: '14px 16px', borderRadius: '14px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
            <span style={{ fontSize: '10px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
              HOSPICE ROOM & BED
            </span>
            <div style={{ fontSize: '16px', fontWeight: '800', color: '#ffffff', marginTop: '3px' }}>
              Suite 402, Bed 03
            </div>
            <span style={{ fontSize: '11px', color: '#94a3b8' }}>Palliative Sanctuary Wing</span>
          </div>

          {/* Attending Doctor / Nurse Name */}
          <div style={{ background: 'rgba(15, 23, 42, 0.8)', padding: '14px 16px', borderRadius: '14px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
            <span style={{ fontSize: '10px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
              DOCTOR & NURSE NAME
            </span>
            <div style={{ fontSize: '15px', fontWeight: '800', color: '#ffffff', marginTop: '3px' }}>
              Dr. C. Thyagarajan, MD
            </div>
            <span style={{ fontSize: '11px', color: '#34d399', fontWeight: '600' }}>Nurse Sanjanaa S., RN</span>
          </div>
        </div>
      </div>
    </div>
  );
}
