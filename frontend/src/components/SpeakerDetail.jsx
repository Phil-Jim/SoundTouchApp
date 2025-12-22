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
  const [selectingSource, setSelectingSource] = useState(null);
  const [spotifyQuery, setSpotifyQuery] = useState('');
  const [spotifyResults, setSpotifyResults] = useState([]);
  const [searchingSpotify, setSearchingSpotify] = useState(false);
  const [spotifySearchType, setSpotifySearchType] = useState('tracks');
  const [playingSpotify, setPlayingSpotify] = useState(null);
  const [spotifyUserId, setSpotifyUserId] = useState(() => {
    return localStorage.getItem('spotifyUserId') || '';
  });
  const [radioQuery, setRadioQuery] = useState('');
  const [radioResults, setRadioResults] = useState([]);
  const [searchingRadio, setSearchingRadio] = useState(false);
  const [playingStation, setPlayingStation] = useState(null);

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

  const handleSelectSource = async (source, sourceAccount) => {
    try {
      // Create unique key for this specific source+account combination
      const sourceKey = sourceAccount ? `${source}:${sourceAccount}` : source;
      setSelectingSource(sourceKey);
      await api.selectSource(device.device_id, source, sourceAccount);
      // Refresh device details to update now playing
      await fetchDeviceDetails();
    } catch (err) {
      console.error('Failed to select source:', err);
      alert(`Failed to select source: ${err.response?.data?.detail || err.message}`);
    } finally {
      setSelectingSource(null);
    }
  };

  const handleSearchSpotify = async () => {
    if (!spotifyQuery || spotifyQuery.trim().length < 2) {
      return;
    }

    try {
      setSearchingSpotify(true);
      let response;

      if (spotifySearchType === 'tracks') {
        response = await api.searchSpotifyTracks(spotifyQuery);
      } else if (spotifySearchType === 'albums') {
        response = await api.searchSpotifyAlbums(spotifyQuery);
      } else if (spotifySearchType === 'playlists') {
        response = await api.searchSpotifyPlaylists(spotifyQuery);
      }

      setSpotifyResults(response.data || response);
    } catch (err) {
      console.error('Failed to search Spotify:', err);
      if (err.response?.status === 503) {
        alert('Spotify is not configured. Please set up Spotify API credentials.');
      } else {
        alert(`Failed to search: ${err.response?.data?.detail || err.message}`);
      }
    } finally {
      setSearchingSpotify(false);
    }
  };

  const handleSpotifyUserIdChange = (newUserId) => {
    setSpotifyUserId(newUserId);
    localStorage.setItem('spotifyUserId', newUserId);
  };

  const handleGetSpotifyUserId = async () => {
    try {
      const response = await api.getSpotifyUserId(device.device_id);
      const data = response.data;
      const userId = data.spotify_user_id;

      if (userId) {
        handleSpotifyUserIdChange(userId);

        if (data.count > 1) {
          alert(
            `Found ${data.count} Spotify accounts on this speaker.\n\n` +
            `Using: ${userId}\n\n` +
            `All accounts: ${data.all_accounts.join(', ')}\n\n` +
            `You can manually enter a different one if needed.`
          );
        } else {
          alert(`Spotify User ID retrieved: ${userId}`);
        }
      }
    } catch (err) {
      console.error('Failed to get Spotify user ID:', err);
      alert(
        err.response?.data?.detail ||
        'Failed to get Spotify User ID from speaker sources.'
      );
    }
  };

  const handlePlaySpotify = async (item) => {
    // Open in Spotify app or web player
    const spotifyUrl = item.uri.replace('spotify:', 'https://open.spotify.com/').replace(/:/g, '/');

    // Try to open in Spotify app first, fallback to web
    window.open(spotifyUrl, '_blank');

    // Copy URI to clipboard as backup
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(item.uri);
      } catch (err) {
        console.error('Failed to copy to clipboard:', err);
      }
    }
  };

  const handleSearchRadio = async () => {
    if (!radioQuery || radioQuery.trim().length < 2) {
      return;
    }

    try {
      setSearchingRadio(true);
      const response = await api.searchTuneIn(radioQuery);
      setRadioResults(response.data || response);
    } catch (err) {
      console.error('Failed to search radio:', err);
      alert(`Failed to search: ${err.response?.data?.detail || err.message}`);
    } finally {
      setSearchingRadio(false);
    }
  };

  const handlePlayStation = async (station) => {
    try {
      setPlayingStation(station.guide_id);
      await api.playTuneInStation(device.device_id, station);
      // Refresh device details
      await fetchDeviceDetails();
    } catch (err) {
      console.error('Failed to play station:', err);
      alert(`Failed to play station: ${err.response?.data?.detail || err.message}`);
    } finally {
      setPlayingStation(null);
    }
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
    backgroundColor: device.is_online ? '#1DB954' : '#dc3545',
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
            <h3 style={sectionTitleStyle}>Select Source</h3>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(0, 1fr))',
              gap: '12px',
            }}>
              {(() => {
                // Filter to only allowed sources
                const allowedSources = ['SPOTIFY', 'TUNEIN', 'BLUETOOTH', 'AUX'];
                const filtered = sources.filter(source => allowedSources.includes(source.source));

                // Group Spotify sources
                const spotifySources = filtered.filter(s => s.source === 'SPOTIFY');
                const otherSources = filtered.filter(s => s.source !== 'SPOTIFY');

                // Create consolidated source list
                const consolidatedSources = [];

                // Add single Spotify entry if there are any Spotify sources
                if (spotifySources.length > 0) {
                  consolidatedSources.push({
                    source: 'SPOTIFY',
                    source_account: spotifySources[0].source_account, // Use first account
                    status: spotifySources[0].status,
                    displayName: 'Spotify'
                  });
                }

                // Add other sources with renamed TUNEIN
                otherSources.forEach(source => {
                  consolidatedSources.push({
                    ...source,
                    displayName: source.source === 'TUNEIN' ? 'Radio' : source.source
                  });
                });

                return consolidatedSources.map((source, index) => {
                  const isActive = source.source === nowPlaying?.source;
                  const sourceKey = source.source_account ? `${source.source}:${source.source_account}` : source.source;
                  const isSelecting = selectingSource === sourceKey;
                  const isUnavailable = source.status === 'UNAVAILABLE';
                  const canSelectWhenUnavailable = ['BLUETOOTH', 'AUX'].includes(source.source);
                  const isDisabled = (selectingSource && !isSelecting) || (isUnavailable && !canSelectWhenUnavailable);

                  return (
                    <button
                      key={index}
                      onClick={() => handleSelectSource(source.source, source.source_account)}
                      disabled={isDisabled || isSelecting}
                      title={
                        isUnavailable && canSelectWhenUnavailable
                          ? `Click to switch to ${source.displayName} (enables pairing/connection)`
                          : isUnavailable
                          ? 'Source unavailable'
                          : ''
                      }
                      style={{
                        padding: '12px',
                        borderRadius: '8px',
                        border: isActive ? '2px solid #1DB954' : '2px solid #444',
                        textAlign: 'center',
                        backgroundColor: isActive ? '#1a1a1a' : 'transparent',
                        cursor: (isDisabled || isSelecting) ? 'not-allowed' : 'pointer',
                        opacity: (isDisabled || isSelecting) ? 0.4 : (isUnavailable && canSelectWhenUnavailable) ? 0.7 : 1,
                        transition: 'all 0.2s',
                        position: 'relative',
                      }}
                      onMouseEnter={(e) => {
                        if (!isDisabled && !isSelecting) {
                          e.currentTarget.style.backgroundColor = '#333';
                          e.currentTarget.style.borderColor = '#1DB954';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.borderColor = '#444';
                        }
                      }}
                    >
                      {isSelecting && (
                        <div style={{
                          width: '16px',
                          height: '16px',
                          border: '2px solid transparent',
                          borderTopColor: '#1DB954',
                          borderRadius: '50%',
                          margin: '0 auto 8px',
                          animation: 'spin 1s linear infinite'
                        }}></div>
                      )}
                      <div style={{
                        fontSize: '14px',
                        fontWeight: '500',
                        color: isActive ? '#1DB954' : (isUnavailable && !canSelectWhenUnavailable ? '#666' : 'white'),
                      }}>
                        {source.displayName}
                        {isUnavailable && canSelectWhenUnavailable && (
                          <span style={{ fontSize: '11px', marginLeft: '4px', opacity: 0.7, color: '#1DB954' }}>
                            (click to pair)
                          </span>
                        )}
                        {isUnavailable && !canSelectWhenUnavailable && (
                          <span style={{ fontSize: '11px', marginLeft: '4px', opacity: 0.7 }}>
                            (unavailable)
                          </span>
                        )}
                      </div>
                    </button>
                  );
                });
              })()}
            </div>
          </div>
        )}

        {/* TuneIn Radio Search */}
        <div style={sectionStyle}>
          <h3 style={sectionTitleStyle}>Search Radio Stations</h3>

          {/* Search Input */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            <input
              type="text"
              value={radioQuery}
              onChange={(e) => setRadioQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearchRadio()}
              placeholder="Search for stations..."
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '8px',
                border: '2px solid #444',
                backgroundColor: '#1a1a1a',
                color: 'white',
                fontSize: '14px',
              }}
            />
            <button
              onClick={handleSearchRadio}
              disabled={searchingRadio || radioQuery.trim().length < 2}
              style={{
                padding: '10px 20px',
                borderRadius: '8px',
                border: '2px solid #1DB954',
                backgroundColor: '#1DB954',
                color: 'white',
                cursor: searchingRadio ? 'wait' : 'pointer',
                opacity: radioQuery.trim().length < 2 ? 0.5 : 1,
                fontWeight: '500',
              }}
            >
              {searchingRadio ? 'Searching...' : 'Search'}
            </button>
          </div>

          {/* Search Results */}
          {radioResults.length > 0 && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
              gap: '12px',
            }}>
              {radioResults.map((station) => {
                const isPlaying = playingStation === station.guide_id;
                return (
                  <button
                    key={station.guide_id}
                    onClick={() => handlePlayStation(station)}
                    disabled={isPlaying}
                    style={{
                      padding: '12px',
                      borderRadius: '8px',
                      border: '2px solid #444',
                      textAlign: 'left',
                      backgroundColor: '#1a1a1a',
                      cursor: isPlaying ? 'wait' : 'pointer',
                      opacity: isPlaying ? 0.7 : 1,
                      transition: 'all 0.2s',
                    }}
                    onMouseEnter={(e) => {
                      if (!isPlaying) {
                        e.currentTarget.style.backgroundColor = '#333';
                        e.currentTarget.style.borderColor = '#1DB954';
                      }
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#1a1a1a';
                      e.currentTarget.style.borderColor = '#444';
                    }}
                  >
                    {isPlaying && (
                      <div style={{
                        width: '16px',
                        height: '16px',
                        border: '2px solid transparent',
                        borderTopColor: '#1DB954',
                        borderRadius: '50%',
                        margin: '0 auto 8px',
                        animation: 'spin 1s linear infinite'
                      }}></div>
                    )}
                    <div style={{
                      fontSize: '14px',
                      fontWeight: '500',
                      color: 'white',
                      marginBottom: '4px',
                    }}>
                      {station.name}
                    </div>
                    {station.subtext && (
                      <div style={{
                        fontSize: '12px',
                        color: '#b3b3b3',
                        marginBottom: '4px',
                      }}>
                        {station.subtext}
                      </div>
                    )}
                    {station.bitrate && (
                      <div style={{
                        fontSize: '11px',
                        color: '#888',
                      }}>
                        {station.bitrate}kbps
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {radioResults.length === 0 && radioQuery && !searchingRadio && (
            <div style={{
              textAlign: 'center',
              padding: '20px',
              color: '#888',
            }}>
              No stations found. Try a different search term.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SpeakerDetail;
