/**
 * SpeakerCard component - displays individual speaker info
 */
import React, { useState, useEffect } from 'react';
import * as api from '../services/api';

const SpeakerCard = ({ device, isInZone, isMaster, zoneInfo, onClick }) => {
  const [nowPlaying, setNowPlaying] = useState(null);
  const [volume, setVolume] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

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
  }, [device.device_id]);

  const handlePowerToggle = async (e) => {
    e.stopPropagation();
    setIsLoading(true);
    try {
      await api.powerToggle(device.device_id);
    } catch (err) {
      console.error('Failed to toggle power:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const getPlayStatusIcon = () => {
    if (!nowPlaying?.play_status) return '⏸';

    switch (nowPlaying.play_status) {
      case 'PLAY':
        return '▶';
      case 'PAUSE':
        return '⏸';
      case 'STOP':
        return '⏹';
      default:
        return '⏸';
    }
  };

  return (
    <div
      onClick={onClick}
      className={`
        bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-lg
        transition-all cursor-pointer p-4 border-2
        ${isInZone ? 'border-primary-500' : 'border-transparent'}
      `}
    >
      {/* Header */}
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
            {device.name}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {device.device_type || 'SoundTouch'}
          </p>
        </div>

        {/* Power Button */}
        <button
          onClick={handlePowerToggle}
          disabled={isLoading}
          className={`
            p-2 rounded-full transition-colors
            ${device.is_online
              ? 'bg-green-500 hover:bg-green-600'
              : 'bg-gray-400 hover:bg-gray-500'
            }
            ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}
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

      {/* Zone Badge */}
      {isInZone && (
        <div className="mb-3">
          <span
            className={`
              inline-block px-2 py-1 rounded-full text-xs font-semibold
              ${isMaster
                ? 'bg-primary-600 text-white'
                : 'bg-primary-200 text-primary-800 dark:bg-primary-900 dark:text-primary-200'
              }
            `}
          >
            {isMaster ? 'Zone Master' : 'In Zone'}
          </span>
        </div>
      )}

      {/* Now Playing */}
      {nowPlaying && (
        <div className="mb-3">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-2xl">{getPlayStatusIcon()}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-800 dark:text-white truncate">
                {nowPlaying.track || nowPlaying.station_name || 'No media'}
              </p>
              {nowPlaying.artist && (
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {nowPlaying.artist}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Volume */}
      {volume && (
        <div className="flex items-center gap-2">
          <span className="text-gray-600 dark:text-gray-400">🔊</span>
          <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-primary-600 h-2 rounded-full transition-all"
              style={{ width: `${volume.actual}%` }}
            />
          </div>
          <span className="text-sm text-gray-600 dark:text-gray-400 w-10 text-right">
            {volume.actual}%
          </span>
        </div>
      )}

      {/* Source */}
      {nowPlaying?.source && (
        <div className="mt-2">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Source: {nowPlaying.source}
          </span>
        </div>
      )}
    </div>
  );
};

export default SpeakerCard;
