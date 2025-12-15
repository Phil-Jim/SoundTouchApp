/**
 * NowPlaying component - shows current playback info with album art
 */
import React from 'react';

const NowPlaying = ({ nowPlaying }) => {
  if (!nowPlaying) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 dark:text-gray-400">No media playing</p>
      </div>
    );
  }

  const { track, artist, album, station_name, art_url, play_status, source } = nowPlaying;

  return (
    <div className="flex flex-col items-center">
      {/* Album Art */}
      <div className="w-64 h-64 mb-6 rounded-lg overflow-hidden shadow-lg bg-gray-200 dark:bg-gray-700">
        {art_url ? (
          <img
            src={art_url}
            alt={track || station_name || 'Now Playing'}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg
              className="w-32 h-32 text-gray-400"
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
      <div className="text-center max-w-md">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
          {track || station_name || 'Unknown'}
        </h2>

        {artist && (
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-1">
            {artist}
          </p>
        )}

        {album && (
          <p className="text-md text-gray-500 dark:text-gray-400 mb-3">
            {album}
          </p>
        )}

        {/* Status and Source */}
        <div className="flex items-center justify-center gap-3 mt-4">
          {play_status && (
            <span
              className={`
                px-3 py-1 rounded-full text-sm font-semibold
                ${
                  play_status === 'PLAY'
                    ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                    : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                }
              `}
            >
              {play_status}
            </span>
          )}

          {source && (
            <span className="px-3 py-1 rounded-full text-sm bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-200">
              {source}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default NowPlaying;
