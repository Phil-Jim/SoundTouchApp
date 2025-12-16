/**
 * VolumeSlider component
 */
import React, { useState, useEffect } from 'react';
import * as api from '../services/api';

const VolumeSlider = ({ deviceId, initialVolume = 50, onVolumeChange }) => {
  const [volume, setVolume] = useState(initialVolume);
  const [isMuted, setIsMuted] = useState(false);
  const [isChanging, setIsChanging] = useState(false);

  useEffect(() => {
    setVolume(initialVolume);
  }, [initialVolume]);

  const handleVolumeChange = async (newVolume) => {
    setVolume(newVolume);
    setIsChanging(true);

    try {
      await api.setVolume(deviceId, newVolume);
      onVolumeChange?.(newVolume);
    } catch (err) {
      console.error('Failed to set volume:', err);
    } finally {
      setIsChanging(false);
    }
  };

  const handleMuteToggle = async () => {
    try {
      await api.toggleMute(deviceId);
      setIsMuted(!isMuted);
    } catch (err) {
      console.error('Failed to toggle mute:', err);
    }
  };

  const getVolumeIcon = () => {
    if (isMuted || volume === 0) return '🔇';
    if (volume < 33) return '🔈';
    if (volume < 66) return '🔉';
    return '🔊';
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '16px',
      width: '100%',
    }}>
      {/* Mute Button */}
      <button
        onClick={handleMuteToggle}
        style={{
          padding: '8px',
          backgroundColor: 'transparent',
          border: 'none',
          borderRadius: '8px',
          cursor: 'pointer',
          minWidth: '44px',
          transition: 'background-color 0.2s',
        }}
        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#444'}
        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
      >
        <span style={{ fontSize: '24px' }}>{getVolumeIcon()}</span>
      </button>

      {/* Volume Slider */}
      <div style={{ flex: 1, position: 'relative' }}>
        <input
          type="range"
          min="0"
          max="100"
          value={volume}
          onChange={(e) => handleVolumeChange(parseInt(e.target.value, 10))}
          style={{
            width: '100%',
            height: '8px',
            backgroundColor: '#444',
            borderRadius: '4px',
            outline: 'none',
            cursor: 'pointer',
            WebkitAppearance: 'none',
            appearance: 'none',
          }}
        />
        <style>
          {`
            input[type="range"]::-webkit-slider-thumb {
              -webkit-appearance: none;
              appearance: none;
              width: 18px;
              height: 18px;
              border-radius: 50%;
              background: #1DB954;
              cursor: pointer;
            }
            input[type="range"]::-moz-range-thumb {
              width: 18px;
              height: 18px;
              border-radius: 50%;
              background: #1DB954;
              border: none;
              cursor: pointer;
            }
          `}
        </style>
      </div>

      {/* Volume Value */}
      <span style={{
        fontSize: '18px',
        fontWeight: '600',
        color: 'white',
        minWidth: '3rem',
        textAlign: 'right',
      }}>
        {volume}%
      </span>

      {isChanging && (
        <span style={{
          fontSize: '12px',
          color: '#b3b3b3',
        }}>...</span>
      )}
    </div>
  );
};

export default VolumeSlider;
