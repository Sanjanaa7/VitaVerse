import React from 'react';
import { Waves, Sun, Moon, Flame, Home, Trees, Layers, CheckCircle2 } from 'lucide-react';

export default function EnvironmentMatrix({ activeEnv, onSelectEnvironment, onScenarioSelect, isStreamingCustom }) {
  const tiers = [
    {
      tierId: 'calm',
      title: 'Tier 1: Deep Relaxation (Parasympathetic Stabilization)',
      subtitle: 'Tranquil aquatic environments for stable and resting comfort states',
      color: '#10b981',
      badgeBg: 'rgba(16, 185, 129, 0.15)',
      environments: [
        {
          key: 'Pool',
          name: 'Tranquil Pool',
          description: 'Crystal azure waters, bright daylight. Deep parasympathetic relaxation.',
          sound: '💧 Pool Water Ripples',
          icon: Waves,
          imageFile: 'pool_360.jpg / pool_8k.exr'
        },
        {
          key: 'BlueLagoon',
          name: 'Blue Lagoon',
          description: 'Serene tropical lagoon. Crystal water and soft daylight for deep comfort.',
          sound: '🌊 Gentle Lagoon Waves',
          icon: Waves,
          imageFile: 'blue_lagoon_4k.exr'
        }
      ]
    },
    {
      tierId: 'adjust',
      title: 'Tier 2: Sensory Recalibration (Mild Restlessness)',
      subtitle: 'Expansive vistas for mild autonomic fluctuations and restless transitions',
      color: '#f59e0b',
      badgeBg: 'rgba(245, 158, 11, 0.15)',
      environments: [
        {
          key: 'Beach',
          name: 'Umhlanga Beach Sunrise',
          description: 'Golden sunrise coastal panorama. Gentle sensory recalibration.',
          sound: '🌊 Ocean Waves',
          icon: Sun,
          imageFile: 'beach_360.jpg / umhlanga_sunrise_8k.exr'
        },
        {
          key: 'NightSky',
          name: 'Rogaland Night Sky',
          description: 'Vast starfield over Norwegian landscape. Awe-inducing open expanse.',
          sound: '🌌 Night Sky Breeze',
          icon: Moon,
          imageFile: 'rogland_clear_night_4k.exr'
        },
        {
          key: 'SunsetFire',
          name: 'Sky on Fire Sunset',
          description: 'Dramatic fiery horizon. Warm stimulating transition environment.',
          sound: '🌅 Twilight Sky Wind',
          icon: Flame,
          imageFile: 'the_sky_is_on_fire_4k.exr'
        }
      ]
    },
    {
      tierId: 'support',
      title: 'Tier 3: Grounded Sanctuary (High Stress Support)',
      subtitle: 'Enclosed, warm, low-stimulation sanctuaries for elevated distress',
      color: '#8b5cf6',
      badgeBg: 'rgba(139, 92, 246, 0.15)',
      environments: [
        {
          key: 'Home',
          name: 'Kerala Heritage Home',
          description: 'Warm teakwood architecture, tranquil courtyard. Low-stimulation refuge for distress.',
          sound: '🐦 Morning Birds Chirping',
          icon: Home,
          imageFile: 'home_360.jpg'
        },
        {
          key: 'MistyPines',
          name: 'Misty Pine Forest',
          description: 'Quiet misty woodland. Grounding natural refuge for elevated autonomic arousal.',
          sound: '🌲 Cold Winter Wind',
          icon: Trees,
          imageFile: 'misty_pines_4k.exr'
        }
      ]
    }
  ];

  const currentSceneName = activeEnv?.scene_name || 'Pool';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* 1. Simulated Patient Profiles (1-Click Clinical Presets) */}
      <div style={{
        background: '#0d1629',
        border: '1px solid rgba(37, 99, 235, 0.25)',
        borderRadius: '20px',
        padding: '24px',
        boxShadow: '0 12px 28px rgba(0, 0, 0, 0.4)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#f8fafc', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Layers size={20} color="#3b82f6" />
              Simulated Patient Profiles (1-Click Clinical Presets)
            </h3>
            <p style={{ fontSize: '11.5px', color: '#94a3b8', margin: '2px 0 0 0' }}>
              Pre-validated physiological profiles to immediately stream target comfort tiers into VR
            </p>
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
            CLINICAL DEMO PRESETS
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
          {/* Scenario 1 */}
          <button
            onClick={() => onScenarioSelect(1)}
            style={{
              padding: '16px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(15, 23, 42, 0.8))',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              color: '#f8fafc',
              textAlign: 'left',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.3)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#34d399' }}>Scenario 1: Stable & Relaxed</span>
              <span style={{ fontSize: '10px', fontWeight: '800', background: 'rgba(16, 185, 129, 0.2)', color: '#34d399', padding: '2px 8px', borderRadius: '10px' }}>CALM</span>
            </div>
            <div style={{ fontSize: '11.5px', color: '#60a5fa', fontFamily: 'monospace', margin: '6px 0' }}>
              SpO₂ 98.0% · HR 68 bpm · HRV 75 ms
            </div>
            <p style={{ fontSize: '11px', color: '#94a3b8', margin: 0 }}>
              High vagal tone, normal sinus rhythm. Streams Tranquil Pool or Blue Lagoon.
            </p>
          </button>

          {/* Scenario 2 */}
          <button
            onClick={() => onScenarioSelect(2)}
            style={{
              padding: '16px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12), rgba(15, 23, 42, 0.8))',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              color: '#f8fafc',
              textAlign: 'left',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.3)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#fbbf24' }}>Scenario 2: Autonomic Fluctuation</span>
              <span style={{ fontSize: '10px', fontWeight: '800', background: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24', padding: '2px 8px', borderRadius: '10px' }}>ADJUST</span>
            </div>
            <div style={{ fontSize: '11.5px', color: '#60a5fa', fontFamily: 'monospace', margin: '6px 0' }}>
              SpO₂ 94.5% · HR 88 bpm · HRV 38 ms
            </div>
            <p style={{ fontSize: '11px', color: '#94a3b8', margin: 0 }}>
              Mild autonomic arousal or restlessness. Streams Beach Sunrise or Night Sky.
            </p>
          </button>

          {/* Scenario 3 */}
          <button
            onClick={() => onScenarioSelect(3)}
            style={{
              padding: '16px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.12), rgba(15, 23, 42, 0.8))',
              border: '1px solid rgba(139, 92, 246, 0.35)',
              color: '#f8fafc',
              textAlign: 'left',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.3)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#c084fc' }}>Scenario 3: Elevated Stress / Distress</span>
              <span style={{ fontSize: '10px', fontWeight: '800', background: 'rgba(139, 92, 246, 0.2)', color: '#c084fc', padding: '2px 8px', borderRadius: '10px' }}>SUPPORT</span>
            </div>
            <div style={{ fontSize: '11.5px', color: '#60a5fa', fontFamily: 'monospace', margin: '6px 0' }}>
              SpO₂ 91.0% · HR 112 bpm · HRV 19 ms
            </div>
            <p style={{ fontSize: '11px', color: '#94a3b8', margin: 0 }}>
              Elevated sympathetic arousal and distress. Streams Kerala Heritage Home or Misty Pines.
            </p>
          </button>
        </div>
      </div>

      {/* 2. Clinical 360° VR Therapeutic Environments (Grid by Tiers) */}
      <div style={{
        background: '#0d1629',
        border: '1px solid rgba(37, 99, 235, 0.25)',
        borderRadius: '20px',
        padding: '24px',
        boxShadow: '0 12px 28px rgba(0, 0, 0, 0.4)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#f8fafc', margin: 0 }}>
              Clinical 360° VR Therapeutic Environments
            </h3>
            <p style={{ fontSize: '11.5px', color: '#94a3b8', margin: '2px 0 0 0' }}>
              7 Curated equirectangular panoramas mapped to palliative care comfort tiers
            </p>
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
            DUAL-SCREEN REMOTE OVERRIDE
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {tiers.map((tier) => (
            <div key={tier.tierId} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '13px', fontWeight: '800', color: tier.color, textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                  ● {tier.title}
                </span>
                <span style={{ fontSize: '11px', color: '#64748b' }}>
                  — {tier.subtitle}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px' }}>
                {tier.environments.map((env) => {
                  const IconComp = env.icon;
                  const isActive = currentSceneName.toLowerCase() === env.key.toLowerCase();

                  return (
                    <div
                      key={env.key}
                      style={{
                        background: isActive 
                          ? 'linear-gradient(135deg, rgba(29, 78, 216, 0.22), #0f1a33)' 
                          : 'rgba(15, 23, 42, 0.7)',
                        border: isActive 
                          ? '1.5px solid #2563eb' 
                          : '1px solid rgba(255, 255, 255, 0.06)',
                        borderRadius: '18px',
                        padding: '18px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '12px',
                        boxShadow: isActive ? '0 8px 24px rgba(37, 99, 235, 0.35)' : 'none',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ fontSize: '15px', fontWeight: '800', color: '#ffffff' }}>
                            {env.name}
                          </div>
                          <div style={{ fontSize: '11px', color: '#60a5fa', fontWeight: '600', marginTop: '2px' }}>
                            {env.sound}
                          </div>
                        </div>
                        <span style={{
                          fontSize: '10px',
                          fontWeight: '800',
                          padding: '3px 8px',
                          borderRadius: '8px',
                          background: tier.badgeBg,
                          color: tier.color,
                          border: `1px solid ${tier.color}40`
                        }}>
                          {tier.tierId.toUpperCase()}
                        </span>
                      </div>

                      <p style={{ fontSize: '11.5px', color: '#94a3b8', margin: 0, lineHeight: 1.4 }}>
                        {env.description}
                      </p>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                        <span style={{ fontSize: '10px', color: '#64748b', fontFamily: 'monospace' }}>
                          {env.imageFile}
                        </span>

                        <button
                          onClick={() => onSelectEnvironment(env.key, tier.tierId)}
                          style={{
                            padding: '8px 16px',
                            borderRadius: '12px',
                            background: isActive 
                              ? 'linear-gradient(135deg, #1d4ed8, #2563eb)' 
                              : 'rgba(255, 255, 255, 0.06)',
                            border: isActive 
                              ? '1px solid rgba(255, 255, 255, 0.2)' 
                              : '1px solid rgba(255, 255, 255, 0.1)',
                            color: '#ffffff',
                            fontSize: '11.5px',
                            fontWeight: '700',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            boxShadow: isActive ? '0 4px 14px rgba(37, 99, 235, 0.4)' : 'none'
                          }}
                        >
                          {isActive ? (
                            <>
                              <CheckCircle2 size={13} color="#34d399" />
                              ● Streaming in VR
                            </>
                          ) : (
                            '▶ Stream to VR'
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
