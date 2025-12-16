/**
 * SpeakerDetail component - detailed view of a single speaker
 */
import React, { useState, useEffect } from 'react';
import * as api from '../services/api';
import NowPlaying from './NowPlaying';
import PlaybackControls from './PlaybackControls';
import VolumeSlider from './VolumeSlider';
import PresetButtons from './PresetButtons';

const SpeakerDetail = ({ device, onBack, onUpdate }) => {
  const [nowPlaying, setNowPlaying] = useState(null);
  const [volume, setVolume] = useState(null);
  const [sources, setSources] = useState([]);
  const [zone, setZone] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDeviceDetails();
    // Refresh data every 10 seconds
    const interval = setInterval(fetchDeviceDetails, 10000);
    return () => clearInterval(interval);
  }, [device.device_id]);

  const fetchDeviceDetails = async () => {
    try {
      const [npResponse, volResponse, sourcesResponse, zoneResponse] = await Promise.all([
        api.getNowPlaying(device.device_id).catch(() => null),
        api.getVolume(device.device_id).catch(() => null),
        api.getSources(device.device_id).catch(() => ({ data: [] })),
        api.getDeviceZone(device.device_id).catch(() => null),
      ]);

      if (npResponse?.data) setNowPlaying(npResponse.data);
      if (volResponse?.data) setVolume(volResponse.data);
      if (sourcesResponse?.data) setSources(sourcesResponse.data);
      if (zoneResponse?.data) setZone(zoneResponse.data);

      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch device details:', err);
      setLoading(false);
    }
  };

  const handlePowerToggle = async () => {
    try {
      await api.powerToggle(device.device_id);
      onUpdate?.();
    } catch (err) {
      console.error('Failed to toggle power:', err);
    }
  };

  const handleVolumeChange = (newVolume) => {
    setVolume({ ...volume, actual: newVolume });
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        backgroundColor: '#1a1a1a'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '48px',
            height: '48px',
            border: '4px solid transparent',
            borderTopColor: '#1DB954',
            borderRadius: '50%',
            margin: '0 auto 16px',
            animation: 'spin 1s linear infinite'
          }}></div>
          <p style={{ color: '#b3b3b3' }}>Loading...</p>
        </div>
      </div>
    );
  }

  const backButtonStyle = {
    padding: '8px',
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background-color 0.2s',
  };

  const powerButtonStyle = {
    padding: '10px 16px',
    backgroundColor: device.is_online ? '#1DB954' : '#666',
    color: 'white',
    border: 'none',
    borderRadius: '20px',
    fontWeight: 'bold',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '14px',
  };

  const sectionStyle = {
    backgroundColor: '#2a2a2a',
    borderRadius: '12px',
    padding: '24px',
    marginBottom: '20px',
  };

  const sectionTitleStyle = {
    fontSize: '18px',
    fontWeight: 'bold',
    color: 'white',
    marginBottom: '16px',
    marginTop: 0,
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#1a1a1a', paddingBottom: '32px' }}>
      {/* Header */}
      <div style={{
        backgroundColor: '#1a1a1a',
        position: 'sticky',
        top: 0,
        zIndex: 10,
        borderBottom: '1px solid #2a2a2a',
      }}>
        <div style={{
          maxWidth: '1000px',
          margin: '0 auto',
          padding: '16px 20px',
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <button
                onClick={onBack}
                style={backButtonStyle}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#2a2a2a'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <svg
                  style={{ width: '24px', height: '24px' }}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
              </button>

              <div>
                <h1 style={{
                  fontSize: '24px',
                  fontWeight: 'bold',
                  color: 'white',
                  margin: 0,
                }}>
                  {device.name}
                </h1>
                <p style={{
                  fontSize: '14px',
                  color: '#b3b3b3',
                  margin: '4px 0 0 0',
                }}>
                  {device.device_type || 'SoundTouch'} • {device.ip_address}
                </p>
              </div>
            </div>

            <button
              onClick={handlePowerToggle}
              style={powerButtonStyle}
            >
              <svg
                style={{ width: '20px', height: '20px' }}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
              <span>Power</span>
            </button>
          </div>
        </div>
      </div>

      <div style={{
        maxWidth: '1000px',
        margin: '0 auto',
        padding: '32px 20px',
      }}>
        {/* Zone Info */}
        {zone && (
          <div style={{
            marginBottom: '24px',
            padding: '16px',
            backgroundColor: '#1DB954',
            borderRadius: '8px',
            opacity: 0.15,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <svg
                style={{ width: '20px', height: '20px', color: '#1DB954' }}
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
              </svg>
              <span style={{ fontWeight: 'bold', color: '#1DB954' }}>
                {zone.master_id === device.device_id
                  ? 'Zone Master'
                  : 'In Multiroom Zone'}
              </span>
            </div>
          </div>
        )}

        {/* Now Playing */}
        <div style={{ marginBottom: '32px' }}>
          <NowPlaying nowPlaying={nowPlaying} />
        </div>

        {/* Playback Controls */}
        <div style={{ marginBottom: '32px' }}>
          <PlaybackControls
            deviceId={device.device_id}
            playStatus={nowPlaying?.play_status}
          />
        </div>

        {/* Volume Control */}
        <div style={sectionStyle}>
          <h3 style={sectionTitleStyle}>Volume</h3>
          <VolumeSlider
            deviceId={device.device_id}
            initialVolume={volume?.actual || 50}
            onVolumeChange={handleVolumeChange}
          />
        </div>

        {/* Presets */}
        <div style={sectionStyle}>
          <PresetButtons deviceId={device.device_id} />
        </div>

        {/* Sources */}
        {sources.length > 0 && (
          <div style={sectionStyle}>
            <h3 style={sectionTitleStyle}>Available Sources</h3>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
              gap: '12px',
            }}>
              {sources.map((source, index) => (
                <div
                  key={index}
                  style={{
                    padding: '12px',
                    borderRadius: '8px',
                    border: source.source === nowPlaying?.source
                      ? '2px solid #1DB954'
                      : '2px solid #444',
                    textAlign: 'center',
                    backgroundColor: source.source === nowPlaying?.source ? '#1a1a1a' : 'transparent',
                  }}
                >
                  <div style={{
                    fontSize: '14px',
                    fontWeight: '500',
                    color: source.source === nowPlaying?.source ? '#1DB954' : 'white',
                  }}>
                    {source.source}
                  </div>
                  {source.source_account && (
                    <div style={{
                      fontSize: '12px',
                      color: '#b3b3b3',
                      marginTop: '4px',
                    }}>
                      {source.source_account}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SpeakerDetail;
