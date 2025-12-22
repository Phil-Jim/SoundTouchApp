/**
 * API service for SoundTouch Controller
 */
import axios from 'axios';

// Base URL for API - defaults to same host
const API_BASE_URL = process.env.REACT_APP_API_URL ?? 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Device Management
export const getDevices = () => api.get('/api/devices');
export const discoverDevices = () => api.get('/api/devices/discover');
export const addDeviceByIP = (ipAddress) => api.post(`/api/devices/add?ip_address=${ipAddress}`);
export const removeDevice = (deviceId) => api.delete(`/api/devices/${deviceId}`);
export const getDeviceInfo = (deviceId) => api.get(`/api/devices/${deviceId}/info`);

// Playback Controls
export const powerToggle = (deviceId) => api.post(`/api/devices/${deviceId}/power`);
export const play = (deviceId) => api.post(`/api/devices/${deviceId}/play`);
export const pause = (deviceId) => api.post(`/api/devices/${deviceId}/pause`);
export const stop = (deviceId) => api.post(`/api/devices/${deviceId}/stop`);
export const nextTrack = (deviceId) => api.post(`/api/devices/${deviceId}/next`);
export const previousTrack = (deviceId) => api.post(`/api/devices/${deviceId}/previous`);

// Volume
export const getVolume = (deviceId) => api.get(`/api/devices/${deviceId}/volume`);
export const setVolume = (deviceId, volume) =>
  api.post(`/api/devices/${deviceId}/volume`, { volume });
export const toggleMute = (deviceId) => api.post(`/api/devices/${deviceId}/mute`);

// Now Playing
export const getNowPlaying = (deviceId) => api.get(`/api/devices/${deviceId}/now-playing`);

// Presets
export const getPresets = (deviceId) => api.get(`/api/devices/${deviceId}/presets`);
export const playPreset = (deviceId, presetId) =>
  api.post(`/api/devices/${deviceId}/presets/${presetId}/play`);

// Sources
export const getSources = (deviceId) => api.get(`/api/devices/${deviceId}/sources`);
export const selectSource = (deviceId, source, sourceAccount = null) =>
  api.post(`/api/devices/${deviceId}/sources/select`, { source, source_account: sourceAccount });

// Zones
export const getZones = () => api.get('/api/zones');
export const createZone = (masterId, slaveIds) =>
  api.post('/api/zones/create', { master_id: masterId, slave_ids: slaveIds });
export const addToZone = (zoneId, deviceId) =>
  api.post(`/api/zones/${zoneId}/add`, { device_id: deviceId });
export const removeFromZone = (zoneId, deviceId) =>
  api.post(`/api/zones/${zoneId}/remove`, { device_id: deviceId });
export const dissolveZone = (zoneId) => api.delete(`/api/zones/${zoneId}`);
export const getDeviceZone = (deviceId) => api.get(`/api/devices/${deviceId}/zone`);

// TuneIn Radio
export const searchTuneIn = (query) => api.get(`/api/tunein/search?query=${encodeURIComponent(query)}`);
export const playTuneInStation = (deviceId, station) =>
  api.post(`/api/devices/${deviceId}/tunein/play`, station);

// Spotify
export const searchSpotifyTracks = (query, limit = 20) =>
  api.get(`/api/spotify/search/tracks?query=${encodeURIComponent(query)}&limit=${limit}`);
export const searchSpotifyAlbums = (query, limit = 20) =>
  api.get(`/api/spotify/search/albums?query=${encodeURIComponent(query)}&limit=${limit}`);
export const searchSpotifyPlaylists = (query, limit = 20) =>
  api.get(`/api/spotify/search/playlists?query=${encodeURIComponent(query)}&limit=${limit}`);
export const getSpotifyUserId = (deviceId) =>
  api.get(`/api/devices/${deviceId}/spotify/user-id`);
export const playSpotify = (deviceId, spotifyData) =>
  api.post(`/api/devices/${deviceId}/spotify/play`, spotifyData);

// Health
export const healthCheck = () => api.get('/api/health');

export default api;
