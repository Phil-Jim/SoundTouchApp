/**
 * NowPlaying component - shows current playback info with album art
 */
import React from 'react';

const NowPlaying = ({ nowPlaying }) => {
  if (!nowPlaying) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 0' }}>
        <p style={{ color: '#b3b3b3' }}>No media playing</p>
      </div>
    );
  }

  const { track, artist, album, station_name, art_url, play_status, source } = nowPlaying;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {/* Album Art */}
      <div style={{
        width: '256px',
        height: '256px',
        marginBottom: '24px',
        borderRadius: '12px',
        overflow: 'hidden',
        boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
        backgroundColor: '#2a2a2a',
      }}>
        {art_url ? (
          <img
            src={art_url}
            alt={track || station_name || 'Now Playing'}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <div style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <svg
              style={{ width: '128px', height: '128px', color: '#666' }}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"
              />
            </svg>
          </div>
        )}
      </div>

      {/* Track Info */}
      <div style={{ textAlign: 'center', maxWidth: '400px' }}>
        <h2 style={{
          fontSize: '24px',
          fontWeight: 'bold',
          color: 'white',
          marginBottom: '8px',
        }}>
          {track || station_name || 'Unknown'}
        </h2>

        {artist && (
          <p style={{
            fontSize: '18px',
            color: '#b3b3b3',
            marginBottom: '4px',
          }}>
            {artist}
          </p>
        )}

        {album && (
          <p style={{
            fontSize: '16px',
            color: '#888',
            marginBottom: '12px',
          }}>
            {album}
          </p>
        )}

        {/* Status and Source */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          marginTop: '16px',
        }}>
          {play_status && (
            <span style={{
              padding: '6px 12px',
              borderRadius: '20px',
              fontSize: '14px',
              fontWeight: '600',
              backgroundColor: play_status === 'PLAY' ? '#1DB954' : '#666',
              color: 'white',
            }}>
              {play_status}
            </span>
          )}

          {source && (
            <span style={{
              padding: '6px 12px',
              borderRadius: '20px',
              fontSize: '14px',
              backgroundColor: '#2a2a2a',
              color: '#1DB954',
              border: '1px solid #1DB954',
            }}>
              {source}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default NowPlaying;
