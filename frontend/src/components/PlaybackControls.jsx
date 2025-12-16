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

  const buttonStyle = {
    padding: '16px',
    borderRadius: '50%',
    transition: 'all 0.2s',
    backgroundColor: '#2a2a2a',
    color: 'white',
    border: 'none',
    cursor: 'pointer',
    minWidth: '56px',
    minHeight: '56px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  };

  const mainButtonStyle = {
    padding: '24px',
    borderRadius: '50%',
    transition: 'all 0.2s',
    backgroundColor: '#1DB954',
    color: 'white',
    border: 'none',
    cursor: 'pointer',
    minWidth: '72px',
    minHeight: '72px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '16px',
    }}>
      {/* Previous */}
      <button
        onClick={handlePrevious}
        disabled={isLoading}
        style={{
          ...buttonStyle,
          opacity: isLoading ? 0.5 : 1,
          cursor: isLoading ? 'not-allowed' : 'pointer',
        }}
        onMouseEnter={(e) => !isLoading && (e.currentTarget.style.backgroundColor = '#1DB954')}
        onMouseLeave={(e) => !isLoading && (e.currentTarget.style.backgroundColor = '#2a2a2a')}
        aria-label="Previous track"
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
            d="M12.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0019 16V8a1 1 0 00-1.6-.8l-5.333 4zM4.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0011 16V8a1 1 0 00-1.6-.8l-5.334 4z"
          />
        </svg>
      </button>

      {/* Stop */}
      <button
        onClick={handleStop}
        disabled={isLoading}
        style={{
          ...buttonStyle,
          opacity: isLoading ? 0.5 : 1,
          cursor: isLoading ? 'not-allowed' : 'pointer',
        }}
        onMouseEnter={(e) => !isLoading && (e.currentTarget.style.backgroundColor = '#1DB954')}
        onMouseLeave={(e) => !isLoading && (e.currentTarget.style.backgroundColor = '#2a2a2a')}
        aria-label="Stop"
      >
        <svg
          style={{ width: '24px', height: '24px' }}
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
          style={{
            ...mainButtonStyle,
            opacity: isLoading ? 0.5 : 1,
            cursor: isLoading ? 'not-allowed' : 'pointer',
          }}
          onMouseEnter={(e) => !isLoading && (e.currentTarget.style.backgroundColor = '#17a74a')}
          onMouseLeave={(e) => !isLoading && (e.currentTarget.style.backgroundColor = '#1DB954')}
          aria-label="Pause"
        >
          <svg
            style={{ width: '32px', height: '32px' }}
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
          style={{
            ...mainButtonStyle,
            opacity: isLoading ? 0.5 : 1,
            cursor: isLoading ? 'not-allowed' : 'pointer',
          }}
          onMouseEnter={(e) => !isLoading && (e.currentTarget.style.backgroundColor = '#17a74a')}
          onMouseLeave={(e) => !isLoading && (e.currentTarget.style.backgroundColor = '#1DB954')}
          aria-label="Play"
        >
          <svg
            style={{ width: '32px', height: '32px' }}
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
        style={{
          ...buttonStyle,
          opacity: isLoading ? 0.5 : 1,
          cursor: isLoading ? 'not-allowed' : 'pointer',
        }}
        onMouseEnter={(e) => !isLoading && (e.currentTarget.style.backgroundColor = '#1DB954')}
        onMouseLeave={(e) => !isLoading && (e.currentTarget.style.backgroundColor = '#2a2a2a')}
        aria-label="Next track"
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
            d="M11.933 12.8a1 1 0 000-1.6L6.6 7.2A1 1 0 005 8v8a1 1 0 001.6.8l5.333-4zM19.933 12.8a1 1 0 000-1.6l-5.333-4A1 1 0 0013 8v8a1 1 0 001.6.8l5.333-4z"
          />
        </svg>
      </button>
    </div>
  );
};

export default PlaybackControls;
