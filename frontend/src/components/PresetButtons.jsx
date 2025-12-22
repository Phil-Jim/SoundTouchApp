/**
 * PresetButtons component - 6 preset buttons
 */
import React, { useState, useEffect } from 'react';
import * as api from '../services/api';

const PresetButtons = ({ deviceId }) => {
  const [presets, setPresets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activePreset, setActivePreset] = useState(null);

  useEffect(() => {
    fetchPresets();
  }, [deviceId]);

  const fetchPresets = async () => {
    try {
      const response = await api.getPresets(deviceId);
      setPresets(response.data);
    } catch (err) {
      console.error('Failed to fetch presets:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePresetClick = async (presetId) => {
    setActivePreset(presetId);
    try {
      // Check if this preset is a Spotify source
      const preset = presets.find((p) => p.preset_id === presetId);

      // If it's a Spotify preset, switch to Spotify source first
      if (preset?.source === 'SPOTIFY' && preset?.source_account) {
        await api.selectSource(deviceId, 'SPOTIFY', preset.source_account);
        // Small delay to let source switch complete
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      // Then play the preset
      await api.playPreset(deviceId, presetId);
    } catch (err) {
      console.error(`Failed to play preset ${presetId}:`, err);
    } finally {
      setTimeout(() => setActivePreset(null), 1000);
    }
  };

  if (loading) {
    return (
      <div style={{
        textAlign: 'center',
        color: '#b3b3b3',
      }}>
        Loading presets...
      </div>
    );
  }

  return (
    <div>
      <h3 style={{
        fontSize: '18px',
        fontWeight: 'bold',
        marginBottom: '12px',
        marginTop: 0,
        color: 'white',
      }}>
        Presets
      </h3>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
        gap: '12px',
      }}>
        {[1, 2, 3, 4, 5, 6].map((presetId) => {
          const preset = presets.find((p) => p.preset_id === presetId);
          const isActive = activePreset === presetId;

          return (
            <button
              key={presetId}
              onClick={() => handlePresetClick(presetId)}
              disabled={!preset?.is_available}
              style={{
                padding: '16px',
                borderRadius: '8px',
                border: isActive ? '2px solid #1DB954' : '2px solid #444',
                backgroundColor: isActive ? '#1a1a1a' : 'transparent',
                minHeight: '80px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: preset?.is_available ? 'pointer' : 'not-allowed',
                opacity: preset?.is_available ? 1 : 0.5,
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                if (preset?.is_available) {
                  e.currentTarget.style.borderColor = '#1DB954';
                  e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.3)';
                }
              }}
              onMouseLeave={(e) => {
                if (preset?.is_available && !isActive) {
                  e.currentTarget.style.borderColor = '#444';
                  e.currentTarget.style.boxShadow = 'none';
                }
              }}
            >
              <div style={{
                fontSize: '24px',
                fontWeight: 'bold',
                color: isActive ? '#1DB954' : 'white',
                marginBottom: '4px',
              }}>
                {presetId}
              </div>
              {preset?.name && (
                <div style={{
                  fontSize: '12px',
                  color: '#b3b3b3',
                  textAlign: 'center',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  width: '100%',
                  padding: '0 8px',
                }}>
                  {preset.name}
                </div>
              )}
              {preset?.source && (
                <div style={{
                  fontSize: '11px',
                  color: '#888',
                  marginTop: '4px',
                }}>
                  {preset.source}
                </div>
              )}
            </button>
          );
        })}
      </div>

      <p style={{
        fontSize: '12px',
        color: '#b3b3b3',
        marginTop: '12px',
        textAlign: 'center',
      }}>
        Use the physical buttons on your speaker to save new presets
      </p>
    </div>
  );
};

export default PresetButtons;
