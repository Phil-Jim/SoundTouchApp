/**
 * PlaybackControls component
 */
import React, { useState } from 'react';
import * as api from '../services/api';

const PlaybackControls = ({ deviceId, playStatus = 'STOP' }) => {
  const [currentStatus, setCurrentStatus] = useState(playStatus);
  const [isLoading, setIsLoading] = useState(false);

  const handlePlay = async () => {
    setIsLoading(true);
    try {
      await api.play(deviceId);
      setCurrentStatus('PLAY');
    } catch (err) {
      console.error('Failed to play:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePause = async () => {
    setIsLoading(true);
    try {
      await api.pause(deviceId);
      setCurrentStatus('PAUSE');
    } catch (err) {
      console.error('Failed to pause:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStop = async () => {
    setIsLoading(true);
    try {
      await api.stop(deviceId);
      setCurrentStatus('STOP');
    } catch (err) {
      console.error('Failed to stop:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrevious = async () => {
    setIsLoading(true);
    try {
      await api.previousTrack(deviceId);
    } catch (err) {
      console.error('Failed to go to previous track:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNext = async () => {
    setIsLoading(true);
    try {
      await api.nextTrack(deviceId);
    } catch (err) {
      console.error('Failed to go to next track:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const buttonClass = `
    p-4 rounded-full transition-all
    bg-gray-200 dark:bg-gray-700
    hover:bg-primary-600 hover:text-white
    disabled:opacity-50 disabled:cursor-not-allowed
    min-w-[56px] min-h-[56px]
  `;

  const mainButtonClass = `
    p-6 rounded-full transition-all
    bg-primary-600 text-white
    hover:bg-primary-700
    disabled:opacity-50 disabled:cursor-not-allowed
    min-w-[72px] min-h-[72px]
  `;

  return (
    <div className="flex items-center justify-center gap-4">
      {/* Previous */}
      <button
        onClick={handlePrevious}
        disabled={isLoading}
        className={buttonClass}
        aria-label="Previous track"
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
            d="M12.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0019 16V8a1 1 0 00-1.6-.8l-5.333 4zM4.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0011 16V8a1 1 0 00-1.6-.8l-5.334 4z"
          />
        </svg>
      </button>

      {/* Stop */}
      <button
        onClick={handleStop}
        disabled={isLoading}
        className={buttonClass}
        aria-label="Stop"
      >
        <svg
          className="w-6 h-6"
          fill="currentColor"
          viewBox="0 0 24 24"
        >
          <rect x="6" y="6" width="12" height="12" rx="2" />
        </svg>
      </button>

      {/* Play/Pause */}
      {currentStatus === 'PLAY' ? (
        <button
          onClick={handlePause}
          disabled={isLoading}
          className={mainButtonClass}
          aria-label="Pause"
        >
          <svg
            className="w-8 h-8"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
          </svg>
        </button>
      ) : (
        <button
          onClick={handlePlay}
          disabled={isLoading}
          className={mainButtonClass}
          aria-label="Play"
        >
          <svg
            className="w-8 h-8"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M8 5v14l11-7z" />
          </svg>
        </button>
      )}

      {/* Next */}
      <button
        onClick={handleNext}
        disabled={isLoading}
        className={buttonClass}
        aria-label="Next track"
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
            d="M11.933 12.8a1 1 0 000-1.6L6.6 7.2A1 1 0 005 8v8a1 1 0 001.6.8l5.333-4zM19.933 12.8a1 1 0 000-1.6l-5.333-4A1 1 0 0013 8v8a1 1 0 001.6.8l5.333-4z"
          />
        </svg>
      </button>
    </div>
  );
};

export default PlaybackControls;
