/**
 * SpeakerCard component - Minimal clean design
 */
import React, { useState, useEffect } from 'react';
import * as api from '../services/api';

const SpeakerCard = ({ device, isInZone, isMaster, zoneInfo, onClick, onRemove, onRefreshDevices }) => {
  const [nowPlaying, setNowPlaying] = useState(null);
  const [volume, setVolume] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);

  useEffect(() => {
    const fetchDeviceStatus = async () => {
      try {
        const [npResponse, volResponse] = await Promise.all([
          api.getNowPlaying(device.device_id).catch(() => null),
          api.getVolume(device.device_id).catch(() => null),
        ]);

        if (npResponse?.data) setNowPlaying(npResponse.data);
        if (volResponse?.data) setVolume(volResponse.data);
      } catch (err) {
        console.error('Failed to fetch device status:', err);
      }
    };

    fetchDeviceStatus();

    // Poll device status every 3 seconds
    const interval = setInterval(fetchDeviceStatus, 3000);
    return () => clearInterval(interval);
  }, [device.device_id]);

  const handlePowerToggle = async (e) => {
    e.stopPropagation();
    setIsLoading(true);
    try {
      await api.powerToggle(device.device_id);
      // Wait a moment for the device to respond, then refresh
      setTimeout(() => {
        if (onRefreshDevices) {
          onRefreshDevices();
        }
      }, 1000);
    } catch (err) {
      console.error('Failed to toggle power:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveClick = (e) => {
    e.stopPropagation();
    setShowRemoveConfirm(true);
  };

  const handleRemoveConfirm = async (e) => {
    e.stopPropagation();
    try {
      await api.removeDevice(device.device_id);
      setShowRemoveConfirm(false);
      onRemove?.(device.device_id);
    } catch (err) {
      console.error('Failed to remove device:', err);
    }
  };

  const handleRemoveCancel = (e) => {
    e.stopPropagation();
    setShowRemoveConfirm(false);
  };

  const cardStyle = {
    backgroundColor: '#2a2a2a',
    borderRadius: '12px',
    padding: '20px',
    cursor: 'pointer',
    transition: 'transform 0.2s, box-shadow 0.2s',
    position: 'relative',
    border: isInZone ? '2px solid #1DB954' : '2px solid transparent',
  };

  const cardHoverStyle = {
    transform: 'translateY(-4px)',
    boxShadow: '0 8px 16px rgba(0,0,0,0.3)',
  };

  return (
    <div
      onClick={onClick}
      style={cardStyle}
      onMouseEnter={(e) => Object.assign(e.currentTarget.style, cardHoverStyle)}
      onMouseLeave={(e) => Object.assign(e.currentTarget.style, { transform: 'translateY(0)', boxShadow: 'none' })}
    >
      {/* Remove button */}
      <button
        onClick={handleRemoveClick}
        style={{
          position: 'absolute',
          top: '8px',
          right: '8px',
          background: 'rgba(0,0,0,0.6)',
          border: 'none',
          borderRadius: '50%',
          width: '28px',
          height: '28px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontSize: '16px',
        }}
      >
        ×
      </button>

      {/* Device name */}
      <h3 style={{
        color: 'white',
        fontSize: '18px',
        fontWeight: 'bold',
        marginBottom: '8px',
        marginTop: 0,
      }}>
        {device.name}
      </h3>

      {/* Status badge */}
      <div style={{ marginBottom: '12px' }}>
        {isInZone && (
          <span style={{
            display: 'inline-block',
            padding: '4px 8px',
            borderRadius: '12px',
            fontSize: '11px',
            fontWeight: 'bold',
            backgroundColor: isMaster ? '#1DB954' : '#444',
            color: 'white',
            marginRight: '8px',
          }}>
            {isMaster ? 'MASTER' : 'ZONE'}
          </span>
        )}
        <span style={{
          display: 'inline-block',
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          backgroundColor: device.is_online ? '#1DB954' : '#666',
        }} />
      </div>

      {/* Now Playing */}
      {nowPlaying ? (
        <div style={{ marginBottom: '12px' }}>
          <p style={{
            color: '#b3b3b3',
            fontSize: '14px',
            margin: '0 0 4px 0',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}>
            {nowPlaying.track || nowPlaying.station_name || 'No media'}
          </p>
          {nowPlaying.artist && (
            <p style={{
              color: '#888',
              fontSize: '12px',
              margin: 0,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>
              {nowPlaying.artist}
            </p>
          )}
        </div>
      ) : (
        <p style={{ color: '#b3b3b3', fontSize: '14px', marginBottom: '12px' }}>
          {device.device_type || 'SoundTouch'}
        </p>
      )}

      {/* Volume bar */}
      {volume && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <span style={{ fontSize: '14px' }}>🔊</span>
          <div style={{
            flex: 1,
            height: '4px',
            backgroundColor: '#444',
            borderRadius: '2px',
            overflow: 'hidden',
          }}>
            <div style={{
              height: '100%',
              width: `${volume.actual}%`,
              backgroundColor: '#1DB954',
              transition: 'width 0.3s',
            }} />
          </div>
          <span style={{ color: '#b3b3b3', fontSize: '12px', minWidth: '35px', textAlign: 'right' }}>
            {volume.actual}%
          </span>
        </div>
      )}

      {/* Power button */}
      <button
        onClick={handlePowerToggle}
        disabled={isLoading}
        style={{
          width: '100%',
          padding: '10px',
          backgroundColor: device.is_online ? '#1DB954' : '#dc3545',
          color: 'white',
          border: 'none',
          borderRadius: '20px',
          fontWeight: 'bold',
          cursor: isLoading ? 'not-allowed' : 'pointer',
          opacity: isLoading ? 0.5 : 1,
          fontSize: '14px',
        }}
      >
        Power
      </button>

      {/* Remove confirmation */}
      {showRemoveConfirm && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.9)',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={handleRemoveCancel}
        >
          <div
            style={{
              backgroundColor: '#333',
              padding: '20px',
              borderRadius: '8px',
              textAlign: 'center',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h4 style={{ color: 'white', marginTop: 0, marginBottom: '8px' }}>Remove?</h4>
            <p style={{ color: '#b3b3b3', fontSize: '14px', marginBottom: '16px' }}>
              Remove "{device.name}"?
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={handleRemoveConfirm}
                style={{
                  flex: 1,
                  padding: '8px',
                  backgroundColor: '#e74c3c',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                Remove
              </button>
              <button
                onClick={handleRemoveCancel}
                style={{
                  flex: 1,
                  padding: '8px',
                  backgroundColor: '#555',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SpeakerCard;
