/**
 * Main App component
 */
import React, { useState, useEffect, useCallback } from 'react';
import './App.css';
import Dashboard from './components/Dashboard';
import SpeakerDetail from './components/SpeakerDetail';
import ZoneManager from './components/ZoneManager';
import { useDevices } from './hooks/useDevices';
import { useZones } from './hooks/useZones';
import { useWebSocket } from './hooks/useWebSocket';

function App() {
  const [view, setView] = useState('dashboard'); // 'dashboard', 'detail', 'zones'
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [darkMode, setDarkMode] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const { devices, loading, error, fetchDevices, discoverDevices, updateDevice } = useDevices();
  const { zones, fetchZones } = useZones();

  // Handle WebSocket messages
  const handleWebSocketMessage = useCallback((message) => {
    const { event_type, device_id, data } = message;

    switch (event_type) {
      case 'volume_update':
      case 'now_playing_update':
      case 'presets_update':
        // Update device state
        updateDevice(device_id, { lastUpdate: Date.now() });
        // Refresh device list
        fetchDevices();
        break;

      case 'zone_update':
        // Refresh zones
        fetchZones();
        break;

      default:
        console.log('Unknown WebSocket event:', event_type);
    }
  }, [updateDevice, fetchDevices, fetchZones]);

  const { isConnected } = useWebSocket(handleWebSocketMessage);

  // Load dark mode preference
  useEffect(() => {
    const savedDarkMode = localStorage.getItem('darkMode') === 'true';
    setDarkMode(savedDarkMode);
    if (savedDarkMode) {
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleDarkMode = () => {
    const newDarkMode = !darkMode;
    setDarkMode(newDarkMode);
    localStorage.setItem('darkMode', newDarkMode.toString());

    if (newDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const handleSelectDevice = (device) => {
    setSelectedDevice(device);
    setView('detail');
  };

  const handleBackToDashboard = () => {
    setView('dashboard');
    setSelectedDevice(null);
    fetchDevices();
  };

  const handleRefresh = async () => {
    await discoverDevices();
    await fetchZones();
  };

  const handleOpenZoneManager = () => {
    setView('zones');
    setShowMenu(false);
  };

  const handleCloseZoneManager = () => {
    setView('dashboard');
    fetchZones();
  };

  if (loading && devices.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400 text-lg">
            Discovering speakers...
          </p>
        </div>
      </div>
    );
  }

  if (error && devices.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
            Connection Error
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            {error}
          </p>
          <button
            onClick={handleRefresh}
            className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700
                       transition-colors font-semibold"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      {/* Top Bar */}
      {view === 'dashboard' && (
        <div className="bg-white dark:bg-gray-800 shadow-sm sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="text-2xl">🔊</div>
                <div>
                  <h1 className="text-xl font-bold text-gray-800 dark:text-white">
                    SoundTouch Controller
                  </h1>
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <span>{devices.length} speakers</span>
                    {zones.length > 0 && <span>• {zones.length} zones</span>}
                    <span>•</span>
                    <span className={`flex items-center gap-1 ${isConnected ? 'text-green-600' : 'text-red-600'}`}>
                      <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-600' : 'bg-red-600'}`}></span>
                      {isConnected ? 'Connected' : 'Disconnected'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Dark Mode Toggle */}
                <button
                  onClick={toggleDarkMode}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  aria-label="Toggle dark mode"
                >
                  {darkMode ? (
                    <svg className="w-6 h-6 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
                    </svg>
                  ) : (
                    <svg className="w-6 h-6 text-gray-700" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
                    </svg>
                  )}
                </button>

                {/* Menu Button */}
                <button
                  onClick={() => setShowMenu(!showMenu)}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  aria-label="Menu"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Dropdown Menu */}
            {showMenu && (
              <div className="absolute right-4 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-30">
                <button
                  onClick={handleOpenZoneManager}
                  className="w-full px-4 py-3 text-left hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors rounded-t-lg"
                >
                  <div className="font-semibold text-gray-800 dark:text-white">Zone Manager</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">Manage multiroom zones</div>
                </button>
                <button
                  onClick={handleRefresh}
                  className="w-full px-4 py-3 text-left hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors rounded-b-lg"
                >
                  <div className="font-semibold text-gray-800 dark:text-white">Scan for Speakers</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">Discover new devices</div>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      {view === 'dashboard' && (
        <Dashboard
          devices={devices}
          zones={zones}
          onSelectDevice={handleSelectDevice}
          onRefresh={handleRefresh}
        />
      )}

      {view === 'detail' && selectedDevice && (
        <SpeakerDetail
          device={selectedDevice}
          onBack={handleBackToDashboard}
          onUpdate={fetchDevices}
        />
      )}

      {view === 'zones' && (
        <ZoneManager
          devices={devices}
          onClose={handleCloseZoneManager}
        />
      )}
    </div>
  );
}

export default App;
