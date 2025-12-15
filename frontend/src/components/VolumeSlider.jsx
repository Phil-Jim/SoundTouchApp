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
    <div className="flex items-center gap-4 w-full">
      {/* Mute Button */}
      <button
        onClick={handleMuteToggle}
        className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg
                   transition-colors min-w-[44px]"
      >
        <span className="text-2xl">{getVolumeIcon()}</span>
      </button>

      {/* Volume Slider */}
      <div className="flex-1">
        <input
          type="range"
          min="0"
          max="100"
          value={volume}
          onChange={(e) => handleVolumeChange(parseInt(e.target.value, 10))}
          className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg
                     appearance-none cursor-pointer
                     [&::-webkit-slider-thumb]:appearance-none
                     [&::-webkit-slider-thumb]:w-4
                     [&::-webkit-slider-thumb]:h-4
                     [&::-webkit-slider-thumb]:rounded-full
                     [&::-webkit-slider-thumb]:bg-primary-600
                     [&::-webkit-slider-thumb]:cursor-pointer
                     [&::-moz-range-thumb]:w-4
                     [&::-moz-range-thumb]:h-4
                     [&::-moz-range-thumb]:rounded-full
                     [&::-moz-range-thumb]:bg-primary-600
                     [&::-moz-range-thumb]:border-0
                     [&::-moz-range-thumb]:cursor-pointer"
        />
      </div>

      {/* Volume Value */}
      <span className="text-lg font-semibold text-gray-700 dark:text-gray-300 min-w-[3rem] text-right">
        {volume}%
      </span>

      {isChanging && (
        <span className="text-xs text-gray-500 dark:text-gray-400">...</span>
      )}
    </div>
  );
};

export default VolumeSlider;
