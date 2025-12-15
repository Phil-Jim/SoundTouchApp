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
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-8">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={onBack}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <svg
                  className="w-6 h-6"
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
                <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
                  {device.name}
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {device.device_type || 'SoundTouch'} • {device.ip_address}
                </p>
              </div>
            </div>

            <button
              onClick={handlePowerToggle}
              className={`
                p-3 rounded-full transition-colors
                ${device.is_online
                  ? 'bg-green-500 hover:bg-green-600'
                  : 'bg-gray-400 hover:bg-gray-500'
                }
              `}
            >
              <svg
                className="w-6 h-6 text-white"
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
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Zone Info */}
        {zone && (
          <div className="mb-6 p-4 bg-primary-50 dark:bg-primary-900 rounded-lg">
            <div className="flex items-center gap-2">
              <svg
                className="w-5 h-5 text-primary-600 dark:text-primary-400"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
              </svg>
              <span className="font-semibold text-primary-800 dark:text-primary-200">
                {zone.master_id === device.device_id
                  ? 'Zone Master'
                  : 'In Multiroom Zone'}
              </span>
            </div>
          </div>
        )}

        {/* Now Playing */}
        <div className="mb-8">
          <NowPlaying nowPlaying={nowPlaying} />
        </div>

        {/* Playback Controls */}
        <div className="mb-8">
          <PlaybackControls
            deviceId={device.device_id}
            playStatus={nowPlaying?.play_status}
          />
        </div>

        {/* Volume Control */}
        <div className="mb-8 bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-white">
            Volume
          </h3>
          <VolumeSlider
            deviceId={device.device_id}
            initialVolume={volume?.actual || 50}
            onVolumeChange={handleVolumeChange}
          />
        </div>

        {/* Presets */}
        <div className="mb-8 bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <PresetButtons deviceId={device.device_id} />
        </div>

        {/* Sources */}
        {sources.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-white">
              Available Sources
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {sources.map((source, index) => (
                <div
                  key={index}
                  className={`
                    p-3 rounded-lg border-2 text-center
                    ${source.source === nowPlaying?.source
                      ? 'border-primary-600 bg-primary-50 dark:bg-primary-900'
                      : 'border-gray-300 dark:border-gray-600'
                    }
                  `}
                >
                  <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {source.source}
                  </div>
                  {source.source_account && (
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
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
